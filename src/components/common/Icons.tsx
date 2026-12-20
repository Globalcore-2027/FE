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

export const HomeIcon = () => (
  <Icon width={2}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M9 22V12h6v10" />
  </Icon>
);

export const RouteIcon = () => (
  <Icon width={2}>
    <circle cx="6" cy="19" r="3" />
    <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
    <circle cx="18" cy="5" r="3" />
  </Icon>
);

export const CalendarIcon = () => (
  <Icon width={2}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icon>
);

export const PeopleIcon = () => (
  <Icon width={2}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);

export const PersonIcon = () => (
  <Icon width={2}>
    <circle cx="12" cy="7" r="4" />
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
  </Icon>
);

export const ForwardIcon = () => (
  <Icon width={2.2}>
    <path d="m9 18 6-6-6-6" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon width={2.2}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const CameraIcon = () => (
  <Icon width={2}>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </Icon>
);

export const ArrowIcon = () => (
  <Icon width={2.2}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

export const EraseIcon = () => (
  <Icon width={2}>
    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
    <path d="m18 9-6 6M12 9l6 6" />
  </Icon>
);

export const ClockIcon = () => (
  <Icon width={2}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
);

export const PinIcon = () => (
  <Icon width={2}>
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icon>
);

export const DownIcon = () => (
  <Icon width={2.4}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

export const UpIcon = () => (
  <Icon width={2.4}>
    <path d="m6 15 6-6 6 6" />
  </Icon>
);
