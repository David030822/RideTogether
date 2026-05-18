import type { CSSProperties, ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
  style?: CSSProperties;
  children?: ReactNode;
};

const IconBase = ({ size = 20, children, style = {}, ...rest }: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}
    {...rest}
  >
    {children}
  </svg>
);

export type IconComponent = (p: IconProps) => React.JSX.Element;

export const Icon = {
  Home: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 11l9-8 9 8" />
      <path d="M5 10v10h14V10" />
    </IconBase>
  ),
  Map: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
      <path d="M9 4v16M15 6v16" />
    </IconBase>
  ),
  Plus: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M12 5v14M5 12h14" />
    </IconBase>
  ),
  List: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </IconBase>
  ),
  User: (p: IconProps) => (
    <IconBase {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </IconBase>
  ),
  Search: (p: IconProps) => (
    <IconBase {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </IconBase>
  ),
  Bell: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M6 8a6 6 0 1112 0c0 7 3 7 3 9H3c0-2 3-2 3-9zM10 21a2 2 0 004 0" />
    </IconBase>
  ),
  ChevronRight: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M9 6l6 6-6 6" />
    </IconBase>
  ),
  ChevronLeft: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M15 6l-6 6 6 6" />
    </IconBase>
  ),
  ChevronDown: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M6 9l6 6 6-6" />
    </IconBase>
  ),
  ArrowRight: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </IconBase>
  ),
  ArrowUpRight: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M7 17L17 7M9 7h8v8" />
    </IconBase>
  ),
  Pin: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M12 22s7-7 7-12a7 7 0 10-14 0c0 5 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </IconBase>
  ),
  Calendar: (p: IconProps) => (
    <IconBase {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </IconBase>
  ),
  Clock: (p: IconProps) => (
    <IconBase {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </IconBase>
  ),
  Mountain: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 20l6-10 4 6 3-4 5 8z" />
    </IconBase>
  ),
  Users: (p: IconProps) => (
    <IconBase {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
      <path d="M16 4.5a3.5 3.5 0 010 7M22 20c0-2.5-1.4-4.7-3.5-5.7" />
    </IconBase>
  ),
  Filter: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 5h18M6 12h12M10 19h4" />
    </IconBase>
  ),
  Heart: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z" />
    </IconBase>
  ),
  Share: (p: IconProps) => (
    <IconBase {...p}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
    </IconBase>
  ),
  Check: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M5 13l4 4L19 7" />
    </IconBase>
  ),
  X: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M6 6l12 12M18 6L6 18" />
    </IconBase>
  ),
  Crown: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 7l4 4 5-7 5 7 4-4-2 12H5z" />
    </IconBase>
  ),
  TrendingUp: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M3 17l6-6 4 4 8-8M14 7h7v7" />
    </IconBase>
  ),
  Sliders: (p: IconProps) => (
    <IconBase {...p}>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h14M18 18h2" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="16" cy="18" r="2" />
    </IconBase>
  ),
  Compass: (p: IconProps) => (
    <IconBase {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M16 8l-2 6-6 2 2-6 6-2z" />
    </IconBase>
  ),
} satisfies Record<string, IconComponent>;
