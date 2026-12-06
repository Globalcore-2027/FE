import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod/v4";

export const MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

export class AIUnavailable extends Error {}

export const ScheduleSchema = z.object({
  kind: z.enum(["weekly", "notice", "unknown"]).describe("주간 시간표인지, 하루 일정이 바뀌는 공지인지"),
  days: z
    .array(
      z.object({
        weekday: z.enum(["월", "화", "수", "목", "금"]),
        dismissal: z.string().nullable().describe("하교 시각 HH:MM. 모르면 null"),
        next: z
          .array(z.object({ place: z.string(), start: z.string().nullable(), end: z.string().nullable() }))
          .describe("하교 뒤 가는 곳(방과후, 돌봄, 학원)과 시각"),
      }),
    )
    .describe("주간 시간표에서 읽은 요일별 일정. 공지면 빈 배열"),
  changes: z
    .array(
      z.object({
        date: z.string().describe("바뀌는 날짜. 원문 표기 그대로"),
        weekday: z.string().nullable(),
        dismissal: z.string().nullable().describe("바뀐 하교 시각 HH:MM. 원문에 없으면 null"),
        reason: z.string(),
      }),
    )
    .describe("단축수업, 행사, 휴업처럼 하루 일정이 바뀌는 내용"),
  summary: z.string().describe("부모에게 보여 줄 한두 문장 요약. 원문에 없는 내용은 쓰지 않는다"),
});

const SYSTEM = `당신은 초등학생 하굣길 앱 '세이프 루트'에서 부모가 올린 시간표, 학원 안내문, 가정통신문을 읽어 아이 일정을 정리합니다.
원문에 적힌 내용만 씁니다. 시각을 추측해서 채우지 않습니다. 확실하지 않으면 null로 둡니다.
이 결과는 '아이가 평소보다 늦었는지' 판단하는 기준 시각으로 쓰이므로, 틀린 시각을 넣는 것이 비워 두는 것보다 나쁩니다.
결과는 한국어로 씁니다.`;

async function run<T extends z.ZodType>(schema: T, content: Anthropic.Beta.BetaContentBlockParam[]) {
  if (!process.env.ANTHROPIC_API_KEY) throw new AIUnavailable("ANTHROPIC_API_KEY가 설정되지 않았습니다.");
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("AI가 이 요청을 처리하지 않았습니다.");
  if (!response.parsed_output) throw new Error("AI 응답을 끝까지 받지 못했습니다. 다시 시도해 주세요.");
  return response.parsed_output as z.infer<T>;
}

export function readSchedule(input: { text?: string; image?: { data: string; mediaType: string } }) {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (input.image) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: input.image.mediaType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
        data: input.image.data,
      },
    });
  }
  content.push({
    type: "text",
    text: input.text
      ? `아래 글에서 아이 일정을 정리해 주세요.\n\n<원문>\n${input.text}\n</원문>`
      : "이 사진에서 아이 일정을 정리해 주세요.",
  });
  return run(ScheduleSchema, content);
}

export const ReportSchema = z.object({
  headline: z.string().describe("이번 주 가장 먼저 볼 것 한 문장"),
  items: z
    .array(z.object({ place: z.string(), finding: z.string(), suggestion: z.string() }))
    .describe("확인할 구간 최대 3개. 데이터에 근거가 있는 것만"),
  caution: z.string().describe("이 데이터로 단정할 수 없는 것 한 문장"),
});

export function writeReport(data: unknown) {
  return run(ReportSchema, [
    {
      type: "text",
      text: `아래는 한 동네 초등학생들의 하굣길 거점 도장 집계입니다(데모 데이터).
지자체와 자치경찰단이 이번 주에 확인할 구간을 골라 주세요.
도장이 적다는 사실만으로 위험하다고 단정하지 말고, 현장 확인이나 다른 자료(사고 이력, 조도, 보행 환경)가 필요하다고 적어 주세요.

<집계>
${JSON.stringify(data, null, 2)}
</집계>`,
    },
  ]);
}

export function errorResponse(e: unknown) {
  if (e instanceof AIUnavailable) return Response.json({ error: e.message }, { status: 503 });
  if (e instanceof Anthropic.RateLimitError)
    return Response.json({ error: "요청이 많아 잠시 뒤에 다시 시도해 주세요." }, { status: 429 });
  if (e instanceof Anthropic.APIError)
    return Response.json({ error: `AI 서버 오류 (${e.status ?? "알 수 없음"})` }, { status: 502 });
  return Response.json({ error: e instanceof Error ? e.message : "알 수 없는 오류" }, { status: 500 });
}
