"use client";

import { createContext, useContext } from "react";

export const DarkContext = createContext(false);
export const useDark = () => useContext(DarkContext);

export const DarkToggle = ({
  dark,
  onToggle,
}: { dark: boolean; onToggle: () => void }) => {
  const W = 64, H = 32, pad = 3, thumb = H - pad * 2;
  return (
    <button
      onClick={onToggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light" : "Dark"}
      style={{
        position: "relative", width: W, height: H, padding: 0,
        borderRadius: 999, border: "1.5px solid var(--rt-line-strong)",
        background: dark ? "var(--rt-ink-2)" : "var(--rt-surface)",
        cursor: "pointer", flexShrink: 0,
        transition: "background .18s ease, border-color .18s ease",
      }}
    >
      <svg
        width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{
          position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)",
          color: dark ? "var(--rt-text-3)" : "var(--rt-orange)",
          opacity: dark ? 0.4 : 1, transition: "opacity .18s ease",
        }}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
      <svg
        width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{
          position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
          color: dark ? "var(--rt-neon)" : "var(--rt-text-3)",
          opacity: dark ? 1 : 0.45, transition: "opacity .18s ease",
        }}
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />
      </svg>
      <div style={{
        position: "absolute", top: pad, left: dark ? W - thumb - pad - 1.5 : pad - 0.5,
        width: thumb, height: thumb, borderRadius: 999,
        background: dark ? "var(--rt-ink)" : "var(--rt-orange)",
        boxShadow: dark
          ? "0 0 0 1.5px var(--rt-neon-deep), 0 2px 6px rgba(0,0,0,0.4)"
          : "0 2px 6px rgba(255,77,26,0.4)",
        transition: "left .22s cubic-bezier(.5,.1,.3,1.4), background .18s ease",
      }} />
    </button>
  );
};
