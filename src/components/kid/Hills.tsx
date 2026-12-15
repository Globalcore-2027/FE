/** 도착, 보물, 캐릭터 화면 뒤에 깔리는 언덕. top은 언덕이 시작하는 높이(화면의 %) */
export default function Hills({ top }: { top: number }) {
  return (
    <svg className="hills" style={{ insetBlockStart: `${top}%` }} viewBox="0 0 390 500" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path d="M0 50C80-6 170-2 220 22C280-8 340-4 390 18V500H0Z" fill="var(--k-hill-far)" />
      <path d="M0 122C110 66 280 70 390 114V500H0Z" fill="var(--k-hill)" />
    </svg>
  );
}
