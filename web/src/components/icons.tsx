import type { SVGProps } from "react";

/** Set de iconos de línea compartido por todo el rediseño Bento Grid — mismo
 * trazo/tamaño en toda la web para que las tiles se vean parte de un solo sistema,
 * sin agregar una librería de iconos como dependencia nueva. */
type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

export function IconHome(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6 9.5V20h12V9.5" />
    </svg>
  );
}

export function IconBuilding(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M9 7h1.5M13.5 7H15M9 11h1.5M13.5 11H15M9 15h1.5M13.5 15H15" />
    </svg>
  );
}

export function IconExpenses(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.4" />
      <path d="M7 6v12M17 6v12" />
    </svg>
  );
}

export function IconReceipt(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 3h12v18l-2.5-1.5L13 21l-1-1.5L11 21l-2.5-1.5L6 21z" />
      <path d="M9 8h6M9 11.5h6M9 15h4" />
    </svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </svg>
  );
}

export function IconVote(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M12 10v8M9 15l3 3 3-3" />
      <path d="M5 20h14" />
    </svg>
  );
}

export function IconWall(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4" width="17" height="16" rx="2" />
      <path d="M7 9h10M7 13h10M7 17h6" />
    </svg>
  );
}

export function IconTicket(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.5a1.8 1.8 0 0 0 0 3.5V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a1.8 1.8 0 0 0 0-3.5z" />
      <path d="M10 7.5v9" strokeDasharray="2 2" />
    </svg>
  );
}

export function IconReserve(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17" />
      <rect x="7" y="12.5" width="4" height="4" rx="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconProvider(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
    </svg>
  );
}

export function IconPhone(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 3.5h3l1.2 4L9 9.5a11 11 0 0 0 5.5 5.5l2-2.2 4 1.2v3a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 5.5 5.1 1.5 1.5 0 0 1 7 3.5Z" />
    </svg>
  );
}

export function IconProtocol(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 4.5 6v6c0 5 3.3 7.8 7.5 9 4.2-1.2 7.5-4 7.5-9V6z" />
      <path d="M9.5 12.2 11.3 14l3.3-4" />
    </svg>
  );
}

export function IconSettlement(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 8h16M4 8l1.5 10.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5L20 8" />
      <path d="M9 4.5h6L16.5 8h-9z" />
      <path d="M9.5 12h5M9.5 15h5" />
    </svg>
  );
}

export function IconUsers(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3 2.7-5.2 6-5.2s6 2.2 6 5.2" />
      <circle cx="17.5" cy="9" r="2.3" />
      <path d="M21 20c0-2.3-1.6-4.1-3.6-4.8" />
    </svg>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12.5 9 17l10.5-11" />
    </svg>
  );
}

export function IconMenu(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function IconCake(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6" />
      <path d="M4 20h16" />
      <path d="M8 12V9M12 12V9M16 12V9" />
      <path d="M8 6.5c0-1 .8-1.5.8-2.5S8 2 8 2M12 6.5c0-1 .8-1.5.8-2.5S12 2 12 2M16 6.5c0-1 .8-1.5.8-2.5S16 2 16 2" />
      <path d="M4 16.5c1 .6 1.8.6 2.7 0 1-.6 1.8-.6 2.7 0 1 .6 1.8.6 2.7 0 1-.6 1.8-.6 2.7 0 1 .6 1.8.6 2.7 0 1-.6 1.8-.6 2.5 0" />
    </svg>
  );
}

export function IconUser(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
    </svg>
  );
}

export function IconBell(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 9.5a5 5 0 0 1 10 0v4.2l1.5 2.3h-13l1.5-2.3z" />
      <path d="M10 18a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconZoomIn(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.3 15.3 21 21M10.5 7.5v6M7.5 10.5h6" />
    </svg>
  );
}

export function IconZoomOut(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.3 15.3 21 21M7.5 10.5h6" />
    </svg>
  );
}

export function IconLogout(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
      <path d="M15 16l4-4-4-4M19 12H9" />
    </svg>
  );
}
