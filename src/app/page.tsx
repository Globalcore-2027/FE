import Link from "next/link";

const DOORS = [
  {
    href: "/spot",
    tag: "아이",
    color: "var(--color-accent)",
    title: "거점 단말",
    text: "학교 정문, 센터, 학원, 집 현관에서 카드를 찍어요",
  },
  {
    href: "/parent",
    tag: "부모",
    color: "var(--color-kakao-mine)",
    title: "부모 카카오톡",
    text: "평소엔 조용하고, 늦을 때만 카톡이 와요",
  },
  {
    href: "/city",
    tag: "동네",
    color: "var(--color-mint)",
    title: "지자체 화면",
    text: "센서가 닿지 않는 하굣길 구간을 숫자로 봐요",
  },
];

export default function Home() {
  return (
    <main className="page">
      <div className="home">
        <div>
          <h1>
            하굣길은 놀이로,
            <br />
            알림은 꼭 필요할 때만
          </h1>
          <p className="home__lead">
            아이는 거점에서 카드를 찍으며 걷고,
            <br />
            부모 카톡은 도장이 평소보다 늦을 때만 울려요.
          </p>
        </div>
        <div className="doors">
          {DOORS.map((d) => (
            <Link key={d.href} href={d.href} className="door" style={{ ["--door-c" as string]: d.color }}>
              <span className="door__tag">{d.tag}</span>
              <strong>{d.title}</strong>
              <span>{d.text}</span>
            </Link>
          ))}
        </div>
        <section className="home__how" aria-label="시연 순서">
          <div className="sheet">
            <h2>창 두 개를 나란히</h2>
            <p>왼쪽에 거점 단말, 오른쪽에 부모 카톡을 띄워요. 같은 브라우저라면 바로 이어져요.</p>
          </div>
          <div className="sheet">
            <h2>시간을 흐르게 하고 찍기</h2>
            <p>위의 시연 시계를 켜고, 정문과 횡단보도와 센터에서 서준 카드를 찍어요.</p>
          </div>
          <div className="sheet">
            <h2>학원 도장을 건너뛰면</h2>
            <p>평소 리듬보다 늦어지는 순간 학원 단말에 먼저 뜨고, 이어서 부모 카톡이 와요.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
