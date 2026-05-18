import type { CSSProperties } from "react";
import { Icon } from "./Icons";

export const Logo = ({
  size = 22,
  color,
}: { size?: number; color?: string }) => {
  const c = color || "var(--rt-text)";
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <svg width={size * 1.4} height={size} viewBox="0 0 32 22" fill="none">
        <path d="M2 11L9 4M2 11L9 18" stroke={c} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 11L21 4M14 11L21 18" stroke="var(--rt-orange)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M26 11L30 11" stroke={c} strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span style={{
        fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "115%",
        fontSize: size * 0.95, letterSpacing: "-0.04em", color: c, lineHeight: 1,
      }}>
        RIDE<span style={{ color: "var(--rt-orange)" }}>/</span>TOGETHER
      </span>
    </div>
  );
};

export const LiveBadge = ({ children = "LIVE" }: { children?: React.ReactNode }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 6,
    background: "var(--rt-neon)", color: "var(--rt-ink)",
    fontFamily: "var(--rt-font-display)", fontWeight: 800, fontSize: 10,
    letterSpacing: "0.1em", padding: "4px 7px 3px", borderRadius: 4,
  }}>
    <span style={{
      width: 6, height: 6, borderRadius: 999, background: "var(--rt-ink)",
      boxShadow: "0 0 0 0 rgba(11,11,12,0.6)",
      animation: "rt-livepulse 1.4s ease-out infinite",
    }} />
    {children}
  </span>
);

export const PhotoPlaceholder = ({
  seed = 0,
  label,
  style = {},
}: { seed?: number; label?: string; style?: CSSProperties }) => {
  const moods = [
    { bg: "linear-gradient(135deg, #C75D2C 0%, #6B2D1A 60%, #1A1209 100%)", tint: "rgba(255,180,80,0.2)" },
    { bg: "linear-gradient(160deg, #2A3D2A 0%, #4A5530 50%, #1A1F12 100%)", tint: "rgba(199,255,62,0.12)" },
    { bg: "linear-gradient(180deg, #3A2A4A 0%, #1F1830 60%, #0A0810 100%)", tint: "rgba(255,100,60,0.18)" },
    { bg: "linear-gradient(150deg, #6B7280 0%, #3F4956 60%, #1A1F26 100%)", tint: "rgba(255,200,120,0.15)" },
    { bg: "linear-gradient(180deg, #C9874A 0%, #8B5436 50%, #2A1810 100%)", tint: "rgba(255,160,80,0.22)" },
    { bg: "linear-gradient(170deg, #4A5258 0%, #2A2F33 60%, #0F1214 100%)", tint: "rgba(120,140,160,0.15)" },
  ];
  const m = moods[seed % moods.length];
  return (
    <div style={{
      position: "relative", width: "100%", height: "100%",
      background: m.bg, overflow: "hidden", ...style,
    }}>
      <div style={{
        position: "absolute", top: "-30%", right: "-20%", width: "70%", height: "70%",
        background: `radial-gradient(circle, ${m.tint} 0%, transparent 60%)`,
      }} />
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 4px)",
        mixBlendMode: "overlay",
      }} />
      <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMax meet" style={{
        position: "absolute", bottom: 0, left: 0, right: 0, width: "100%", height: "70%",
        opacity: 0.35,
      }}>
        <ellipse cx="20" cy="56" rx="9" ry="2" fill="rgba(0,0,0,0.6)" />
        <ellipse cx="60" cy="56" rx="9" ry="2" fill="rgba(0,0,0,0.6)" />
        <line x1="0" y1="55" x2="100" y2="55" stroke="rgba(255,255,255,0.25)" strokeWidth="0.4" />
        <g fill="rgba(0,0,0,0.85)">
          <circle cx="20" cy="50" r="6" />
          <circle cx="32" cy="50" r="6" />
          <path d="M20 50 L26 38 L32 50 L28 38 L30 32 L26 30 L24 32 L26 38" strokeWidth="1.5" stroke="rgba(0,0,0,0.85)" fill="none" />
          <circle cx="26" cy="28" r="2.5" />
        </g>
        <g fill="rgba(0,0,0,0.7)">
          <circle cx="55" cy="50" r="5" />
          <circle cx="65" cy="50" r="5" />
          <path d="M55 50 L60 40 L65 50 L62 40 L63 35 L60 33 L58 35 L60 40" strokeWidth="1.3" stroke="rgba(0,0,0,0.7)" fill="none" />
          <circle cx="60" cy="31" r="2" />
        </g>
      </svg>
      {label && (
        <div style={{
          position: "absolute", bottom: 10, left: 12,
          fontFamily: "var(--rt-font-mono)", fontSize: 9,
          color: "rgba(255,255,255,0.55)", letterSpacing: "0.1em",
        }}>{label}</div>
      )}
    </div>
  );
};

export const Avatar = ({
  size = 32,
  seed = 0,
  ring = false,
  online = false,
}: { size?: number; seed?: number; ring?: boolean; online?: boolean }) => {
  const colors: [string, string][] = [
    ["#FF4D1A", "#FFAE82"],
    ["#0B0B0C", "#3A3A40"],
    ["#C7FF3E", "#7DBF1E"],
    ["#2A4D6E", "#5A7D9E"],
    ["#8B4513", "#C4793F"],
    ["#5E3A8C", "#9870C8"],
  ];
  const [a, b] = colors[seed % colors.length];
  const initials = ["MK", "JL", "TR", "SA", "DV", "EM", "NO", "PB"][seed % 8];
  return (
    <div style={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
      <div style={{
        width: size, height: size, borderRadius: 999,
        background: `linear-gradient(135deg, ${a}, ${b})`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontFamily: "var(--rt-font-display)", fontWeight: 700,
        fontSize: size * 0.36, letterSpacing: "-0.02em",
        border: ring ? "2px solid var(--rt-orange)" : "none",
        boxShadow: ring ? "0 0 0 2px var(--rt-surface)" : "none",
      }}>{initials}</div>
      {online && (
        <span style={{
          position: "absolute", bottom: 0, right: 0,
          width: size * 0.3, height: size * 0.3, borderRadius: 999,
          background: "var(--rt-neon-deep)",
          border: "2px solid var(--rt-surface)",
        }} />
      )}
    </div>
  );
};

export const AvatarStack = ({
  count = 4,
  size = 24,
  more = 0,
}: { count?: number; size?: number; more?: number }) => (
  <div style={{ display: "inline-flex", alignItems: "center" }}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} style={{ marginLeft: i === 0 ? 0 : -size * 0.35 }}>
        <Avatar size={size} seed={i + 1} />
      </div>
    ))}
    {more > 0 && (
      <div style={{
        marginLeft: -size * 0.35, width: size, height: size, borderRadius: 999,
        background: "var(--rt-surface)", border: "2px solid var(--rt-bg)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: size * 0.36,
        color: "var(--rt-text)", letterSpacing: "-0.02em",
      }}>+{more}</div>
    )}
  </div>
);

export const TabBar = ({ active = "home" }: { active?: string }) => {
  const items = [
    { id: "home", label: "Home", icon: Icon.Home },
    { id: "map", label: "Map", icon: Icon.Map },
    { id: "create", label: "", icon: Icon.Plus, primary: true },
    { id: "rides", label: "Rides", icon: Icon.List },
    { id: "profile", label: "You", icon: Icon.User },
  ];
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-around",
      padding: "10px 18px 22px",
      background: "var(--rt-surface)",
      borderTop: "1px solid var(--rt-line)",
    }}>
      {items.map(it => {
        const I = it.icon;
        const isActive = it.id === active;
        if (it.primary) {
          return (
            <button key={it.id} style={{
              width: 56, height: 56, borderRadius: 999, border: "none",
              background: "var(--rt-orange)", color: "#fff",
              boxShadow: "0 6px 20px rgba(255,77,26,0.4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", marginTop: -22,
            }}>
              <I size={26} />
            </button>
          );
        }
        return (
          <button key={it.id} style={{
            background: "transparent", border: "none", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            padding: "4px 8px",
            color: isActive ? "var(--rt-orange)" : "var(--rt-text-3)",
          }}>
            <I size={22} />
            <span style={{
              fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 10,
              letterSpacing: "0.04em",
            }}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
};
