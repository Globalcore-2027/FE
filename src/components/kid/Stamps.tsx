/** 오늘 찍은 발자국 */
export default function Stamps({ done, total, big = false }: { done: number; total: number; big?: boolean }) {
  return (
    <div className={big ? "stamps is-big" : "stamps"} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="stamp" data-on={i < done}>
          <svg viewBox="-8 -8 16 16" fill="currentColor">
            <path d="M-1.2 6C-6.5 6-6.5-1-2.6-7C-1-5-.9 1-1.2 6ZM1.2 6C6.5 6 6.5-1 2.6-7C1-5 .9 1 1.2 6Z" />
          </svg>
        </span>
      ))}
    </div>
  );
}
