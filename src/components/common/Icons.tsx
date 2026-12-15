import type { ReactNode } from "react";

function Icon({ children, width = 2.4 }: { children: ReactNode; width?: number }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const CheckIcon = () => (
  <Icon width={3.6}>
    <path d="M20 6 9 17l-5-5" />
  </Icon>
);

export const LockIcon = () => (
  <Icon>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Icon>
);

export const PhoneIcon = () => (
  <Icon width={2.2}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </Icon>
);

export const BackIcon = () => (
  <Icon width={2.8}>
    <path d="m15 18-6-6 6-6" />
  </Icon>
);

export const StarIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="var(--k-sun)" stroke="var(--k-sun-deep)" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26Z" />
  </svg>
);
