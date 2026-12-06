import { errorResponse, writeReport } from "@/lib/ai";
import { reportInput } from "@/lib/city";

export const maxDuration = 120;

export async function POST() {
  try {
    return Response.json({ report: await writeReport(reportInput()) });
  } catch (e) {
    return errorResponse(e);
  }
}
