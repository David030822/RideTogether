import type { ReactNode } from "react";
import { Icon } from "./Icons";
import { Avatar, AvatarStack, LiveBadge, PhotoPlaceholder, TabBar } from "./Shared";
import { useDark } from "./Dark";

type Ride = {
  seed: number;
  title: string;
  location: string;
  distance: string;
  km: number;
  elev: number;
  pace: string;
  timeNum: string;
  timeLabel: string;
  joined: number;
  cap: number;
  type: string;
  live: boolean;
  coords: string;
};

const RIDES: Ride[] = [
  { seed: 0, title: "Sunrise gravel push", location: "Berliner Forst", distance: "2.4", km: 68, elev: 420, pace: "24-28 KM/H", timeNum: "06:00", timeLabel: "TUE · TOMORROW", joined: 7, cap: 12, type: "GRAVEL", live: true, coords: "52.5N · 13.4E" },
  { seed: 1, title: "Tempo loop after work", location: "Grunewald → Wannsee", distance: "5.1", km: 42, elev: 180, pace: "28-32 KM/H", timeNum: "18:30", timeLabel: "TUE · TODAY", joined: 4, cap: 8, type: "ROAD", live: false, coords: "52.4N · 13.2E" },
  { seed: 4, title: "Coffee ride · social", location: "Kreuzberg", distance: "0.8", km: 22, elev: 60, pace: "20-22 KM/H", timeNum: "09:30", timeLabel: "SAT", joined: 11, cap: 20, type: "CASUAL", live: false, coords: "52.5N · 13.4E" },
];

const RideCard = ({ ride, large = false }: { ride: Ride; large?: boolean }) => (
  <div style={{
    background: "var(--rt-surface)",
    borderRadius: "var(--rt-r-card)",
    border: "1px solid var(--rt-line)",
    overflow: "hidden",
    boxShadow: "var(--rt-shadow-1)",
  }}>
    <div style={{ position: "relative", height: large ? 160 : 120 }}>
      <PhotoPlaceholder seed={ride.seed} label={ride.coords} />
      <div style={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 6 }}>
        {ride.live && <LiveBadge>FILLING FAST</LiveBadge>}
        <span className="rt-chip rt-chip-ink">
          <Icon.Mountain size={11} /> {ride.type}
        </span>
      </div>
      <div style={{ position: "absolute", top: 12, right: 12 }}>
        <span style={{
          background: "rgba(11,11,12,0.7)", backdropFilter: "blur(8px)",
          color: "#fff", padding: "6px 10px", borderRadius: 999,
          fontFamily: "var(--rt-font-mono)", fontSize: 11, fontWeight: 600,
        }}>{ride.distance} km away</span>
      </div>
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        padding: "10px 12px",
        background: "linear-gradient(180deg, transparent, rgba(0,0,0,0.65))",
        display: "flex", justifyContent: "space-between", alignItems: "flex-end",
      }}>
        <div style={{ color: "#fff", fontFamily: "var(--rt-font-mono)", fontSize: 10, letterSpacing: "0.1em" }}>
          {ride.km} KM · {ride.elev} M ↑
        </div>
        <div style={{
          color: "var(--rt-neon)", fontFamily: "var(--rt-font-display)", fontWeight: 800,
          fontSize: 12, letterSpacing: "0.04em",
        }}>{ride.pace}</div>
      </div>
    </div>
    <div style={{ padding: "14px 14px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="rt-h2" style={{ marginBottom: 4 }}>{ride.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--rt-text-2)", fontSize: 12 }}>
            <Icon.Pin size={13} /> {ride.location}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="rt-num" style={{ fontSize: 22, color: "var(--rt-orange)", lineHeight: 1 }}>
            {ride.timeNum}
          </div>
          <div style={{
            fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 10,
            letterSpacing: "0.08em", color: "var(--rt-text-3)", textTransform: "uppercase",
          }}>{ride.timeLabel}</div>
        </div>
      </div>
      <div style={{
        marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--rt-line)",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <AvatarStack count={Math.min(ride.joined, 3)} size={22} more={Math.max(0, ride.joined - 3)} />
          <span style={{ fontSize: 12, color: "var(--rt-text-2)" }}>
            <strong style={{ color: "var(--rt-text)" }}>{ride.joined}</strong> / {ride.cap} riders
          </span>
        </div>
        <button style={{
          background: "var(--rt-ink)", color: "#fff", border: "none",
          padding: "8px 16px", borderRadius: 999, cursor: "pointer",
          fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 12,
          display: "inline-flex", alignItems: "center", gap: 5,
        }}>
          JOIN <span style={{ color: "var(--rt-neon)" }}>→</span>
        </button>
      </div>
    </div>
  </div>
);

export const ScreenHome = () => (
  <div className="rt-app" style={{
    width: "100%", height: "100%", overflow: "auto",
    paddingTop: 56, paddingBottom: 90,
  }}>
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "0 18px 14px",
    }}>
      <div>
        <div style={{ fontSize: 12, color: "var(--rt-text-3)", fontFamily: "var(--rt-font-display)", fontWeight: 600, letterSpacing: "0.04em" }}>
          TUESDAY · 14 MAY
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
          <span className="rt-h1">Berlin</span>
          <Icon.ChevronDown size={20} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button style={{ width: 40, height: 40, borderRadius: 999, border: "1.5px solid var(--rt-line)", background: "var(--rt-surface)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative" }}>
          <Icon.Bell size={18} />
          <span style={{ position: "absolute", top: 8, right: 9, width: 8, height: 8, borderRadius: 999, background: "var(--rt-orange)", border: "2px solid var(--rt-surface)" }} />
        </button>
        <Avatar size={40} seed={1} />
      </div>
    </div>

    <div style={{ padding: "0 18px 18px" }}>
      <div style={{
        background: "var(--rt-ink)", color: "#fff", borderRadius: 24,
        padding: "20px 20px 22px", position: "relative", overflow: "hidden",
      }}>
        <div className="rt-stripes-orange" style={{
          position: "absolute", top: -10, right: -10, width: 120, height: 120,
          opacity: 0.18, transform: "rotate(8deg)",
        }} />
        <div style={{ position: "relative" }}>
          <LiveBadge>3 LIVE</LiveBadge>
          <div style={{ marginTop: 12, lineHeight: 1.05 }}>
            <span className="rt-display-l" style={{ color: "#fff" }}>3 rides</span>
            <span className="rt-display-l" style={{ color: "var(--rt-text-on-dark-2)" }}> near you</span>
            <br />
            <span className="rt-display-l" style={{ color: "var(--rt-orange)" }}>today.</span>
          </div>
          <div style={{
            marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12,
          }}>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.66)", maxWidth: 200, lineHeight: 1.45 }}>
              Closest one starts in <strong style={{ color: "var(--rt-neon)" }}>4h 12m</strong> — 2.4 km from you.
            </div>
            <button style={{
              background: "var(--rt-orange)", color: "#fff", border: "none",
              padding: "11px 16px", borderRadius: 999, cursor: "pointer",
              fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 13,
              whiteSpace: "nowrap",
            }}>See all →</button>
          </div>
        </div>
      </div>
    </div>

    <div style={{ padding: "0 18px 14px", display: "flex", gap: 8 }}>
      <div style={{ flex: 1, position: "relative" }}>
        <Icon.Search size={16} style={{ position: "absolute", left: 14, top: 14, color: "var(--rt-text-3)" }} />
        <input className="rt-input" placeholder="Search rides, riders, places"
          style={{ paddingLeft: 38, height: 44, fontSize: 13 }} />
      </div>
      <button style={{
        width: 44, height: 44, borderRadius: 12, border: "1.5px solid var(--rt-line)",
        background: "var(--rt-surface)", display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", position: "relative",
      }}>
        <Icon.Filter size={18} />
        <span style={{ position: "absolute", top: -4, right: -4, background: "var(--rt-orange)", color: "#fff", fontSize: 9, fontWeight: 800, fontFamily: "var(--rt-font-display)", borderRadius: 999, width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid var(--rt-bg)" }}>2</span>
      </button>
    </div>

    <div style={{ display: "flex", gap: 8, padding: "0 18px 16px", overflowX: "auto" }}>
      {[
        { label: "Within 50 km", active: true },
        { label: "Today", active: true },
        { label: "Road" },
        { label: "Gravel" },
        { label: "Casual" },
      ].map((c, i) => (
        <span key={i} className={`rt-chip ${c.active ? "rt-chip-ink" : "rt-chip-line"}`}
          style={{ height: 28, padding: "0 12px", fontSize: 11, whiteSpace: "nowrap" }}>
          {c.label}
        </span>
      ))}
    </div>

    <div style={{ padding: "6px 18px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div className="rt-label">▸ Up next</div>
      <a style={{ fontSize: 12, fontWeight: 700, color: "var(--rt-orange)", fontFamily: "var(--rt-font-display)" }}>All →</a>
    </div>

    <div style={{ padding: "0 18px", display: "flex", flexDirection: "column", gap: 14 }}>
      {RIDES.slice(0, 3).map((r, i) => <RideCard key={i} ride={r} large={i === 0} />)}
    </div>
  </div>
);

export const ScreenMap = () => {
  const pins = [
    { x: 32, y: 28, n: 7, big: true, live: true },
    { x: 62, y: 36, n: 4 },
    { x: 48, y: 58, n: 11 },
    { x: 76, y: 70, n: 6 },
    { x: 22, y: 66, n: 3 },
    { x: 70, y: 22, n: 5 },
  ];
  return (
    <div className="rt-app" style={{ width: "100%", height: "100%", position: "relative" }}>
      <div className="rt-map" style={{ position: "absolute", inset: 0 }}>
        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M 32 28 Q 48 32, 62 36 T 76 70" fill="none" stroke="var(--rt-orange)" strokeWidth="0.5" strokeDasharray="0.8 0.8" opacity="0.6" />
          <path d="M 22 66 Q 35 60, 48 58" fill="none" stroke="var(--rt-orange)" strokeWidth="0.5" strokeDasharray="0.8 0.8" opacity="0.5" />
        </svg>

        <div style={{
          position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)",
          width: 280, height: 280, borderRadius: 999,
          border: "2px dashed var(--rt-orange)", opacity: 0.5,
        }} />
        <div style={{
          position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)",
          width: 280, height: 280, borderRadius: 999,
          background: "radial-gradient(circle, rgba(255,77,26,0.12), transparent 70%)",
        }} />

        <div style={{ position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)" }}>
          <div style={{
            width: 18, height: 18, borderRadius: 999, background: "var(--rt-orange)",
            border: "3px solid #fff", boxShadow: "0 4px 14px rgba(255,77,26,0.5)",
          }} />
        </div>

        {pins.map((p, i) => (
          <div key={i} style={{
            position: "absolute", left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%, -100%)",
          }}>
            {p.live && (
              <div style={{
                position: "absolute", left: "50%", top: "100%", transform: "translate(-50%, -50%)",
                width: 30, height: 30, borderRadius: 999, background: "var(--rt-neon)",
                animation: "rt-mappulse 1.8s ease-out infinite",
              }} />
            )}
            <div style={{
              background: p.big ? "var(--rt-orange)" : "var(--rt-ink)",
              color: "#fff", padding: "6px 10px 8px", borderRadius: 12,
              fontFamily: "var(--rt-font-display)", fontWeight: 800,
              fontSize: p.big ? 14 : 12, lineHeight: 1,
              display: "flex", alignItems: "center", gap: 5,
              boxShadow: "0 6px 16px rgba(0,0,0,0.25)",
              position: "relative",
            }}>
              {p.n}
              <span style={{ fontSize: 9, fontWeight: 700, opacity: 0.8, letterSpacing: "0.08em" }}>RIDERS</span>
              <div style={{
                position: "absolute", left: "50%", top: "100%", transform: "translateX(-50%)",
                width: 0, height: 0,
                borderLeft: "6px solid transparent", borderRight: "6px solid transparent",
                borderTop: `8px solid ${p.big ? "#FF4D1A" : "var(--rt-ink)"}`,
              }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", top: 56, left: 16, right: 16, display: "flex", gap: 8 }}>
        <button style={{
          width: 44, height: 44, borderRadius: 999, border: "none", background: "var(--rt-surface)",
          boxShadow: "var(--rt-shadow-2)", display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer",
        }}>
          <Icon.ChevronLeft size={20} />
        </button>
        <div style={{
          flex: 1, height: 44, borderRadius: 999, background: "var(--rt-surface)",
          boxShadow: "var(--rt-shadow-2)", display: "flex", alignItems: "center", padding: "0 16px", gap: 10,
        }}>
          <Icon.Search size={16} style={{ color: "var(--rt-text-3)" }} />
          <span style={{ flex: 1, fontSize: 13, color: "var(--rt-text-2)" }}>Berlin · 50 km radius</span>
          <Icon.Sliders size={16} style={{ color: "var(--rt-orange)" }} />
        </div>
      </div>

      <div style={{ position: "absolute", top: 112, left: 16, right: 16, display: "flex", gap: 6, flexWrap: "wrap" }}>
        {["Today", "Road", "Gravel", "20-30 km/h"].map((l, i) => (
          <span key={i} className="rt-chip rt-chip-ink" style={{ boxShadow: "var(--rt-shadow-1)", height: 26, padding: "0 10px" }}>
            {l}
          </span>
        ))}
      </div>

      <button style={{
        position: "absolute", right: 16, bottom: 240,
        width: 44, height: 44, borderRadius: 999, border: "none", background: "var(--rt-surface)",
        boxShadow: "var(--rt-shadow-2)", display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", color: "var(--rt-orange)",
      }}>
        <Icon.Compass size={20} />
      </button>

      <div style={{
        position: "absolute", left: 0, right: 0, bottom: 0,
        background: "var(--rt-surface)", borderRadius: "24px 24px 0 0",
        padding: "10px 18px 24px",
        boxShadow: "0 -10px 30px rgba(0,0,0,0.10)",
      }}>
        <div style={{
          width: 40, height: 5, borderRadius: 99, background: "var(--rt-line-strong)",
          margin: "0 auto 14px",
        }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
          <div>
            <span className="rt-h1">26 rides</span>
            <span style={{ fontSize: 13, color: "var(--rt-text-2)", marginLeft: 6 }}>in this area</span>
          </div>
          <a style={{ fontSize: 12, fontWeight: 700, color: "var(--rt-orange)", fontFamily: "var(--rt-font-display)" }}>List view →</a>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {RIDES.slice(0, 2).map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ width: 56, height: 56, borderRadius: 12, overflow: "hidden", flexShrink: 0 }}>
                <PhotoPlaceholder seed={r.seed} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                  <span className="rt-chip rt-chip-line" style={{ fontSize: 9, padding: "2px 6px" }}>{r.type}</span>
                  {r.live && <span style={{ fontSize: 10, fontWeight: 800, color: "var(--rt-neon-deep)", fontFamily: "var(--rt-font-display)", letterSpacing: "0.06em" }}>● LIVE</span>}
                </div>
                <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{r.title}</div>
                <div style={{ fontSize: 11, color: "var(--rt-text-2)" }}>{r.km} km · {r.timeNum} · {r.joined}/{r.cap}</div>
              </div>
              <div className="rt-num" style={{ fontSize: 18, color: "var(--rt-orange)" }}>
                {r.distance}<span style={{ fontSize: 10, color: "var(--rt-text-3)", marginLeft: 2 }}>KM</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ScreenRideDetail = () => (
  <div className="rt-app" style={{ width: "100%", height: "100%", overflow: "auto", paddingBottom: 110 }}>
    <div style={{ position: "relative", height: 320 }}>
      <PhotoPlaceholder seed={0} label="DOLOMITES · 06:42" />
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, rgba(11,11,12,0.4) 0%, transparent 30%, rgba(11,11,12,0.6) 100%)",
      }} />

      <div style={{ position: "absolute", top: 56, left: 16, right: 16, display: "flex", justifyContent: "space-between" }}>
        <button style={{
          width: 40, height: 40, borderRadius: 999, border: "none",
          background: "rgba(11,11,12,0.5)", backdropFilter: "blur(8px)",
          color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}><Icon.ChevronLeft size={20} /></button>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{
            width: 40, height: 40, borderRadius: 999, border: "none",
            background: "rgba(11,11,12,0.5)", backdropFilter: "blur(8px)",
            color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
          }}><Icon.Share size={18} /></button>
          <button style={{
            width: 40, height: 40, borderRadius: 999, border: "none",
            background: "rgba(11,11,12,0.5)", backdropFilter: "blur(8px)",
            color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
          }}><Icon.Heart size={18} /></button>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: 18, left: 18, right: 18 }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <LiveBadge>FILLING FAST</LiveBadge>
          <span className="rt-chip rt-chip-ink" style={{ background: "rgba(11,11,12,0.7)", backdropFilter: "blur(8px)" }}>
            <Icon.Mountain size={11} /> GRAVEL
          </span>
        </div>
        <div className="rt-display-l" style={{ color: "#fff" }}>Sunrise gravel push</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, color: "rgba(255,255,255,0.85)", fontSize: 13 }}>
          <Icon.Pin size={14} /> Berliner Forst · 2.4 km from you
        </div>
      </div>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", borderBottom: "1px solid var(--rt-line)", background: "var(--rt-surface)" }}>
      {[
        { label: "DISTANCE", value: "68", unit: "km" },
        { label: "ELEVATION", value: "420", unit: "m" },
        { label: "PACE", value: "24-28", unit: "km/h" },
        { label: "DURATION", value: "2:45", unit: "h" },
      ].map((s, i) => (
        <div key={i} style={{
          padding: "14px 8px", textAlign: "center",
          borderRight: i < 3 ? "1px solid var(--rt-line)" : "none",
        }}>
          <div className="rt-num" style={{ fontSize: 22, color: "var(--rt-text)", lineHeight: 1 }}>
            {s.value}<span style={{ fontSize: 11, color: "var(--rt-text-3)", marginLeft: 2, fontWeight: 600 }}>{s.unit}</span>
          </div>
          <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 9, letterSpacing: "0.1em", color: "var(--rt-text-3)", marginTop: 5 }}>{s.label}</div>
        </div>
      ))}
    </div>

    <div style={{ padding: "20px 18px" }}>
      <div style={{
        background: "var(--rt-ink)", color: "#fff", borderRadius: 18, padding: 18,
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div>
          <div className="rt-label" style={{ color: "var(--rt-neon)", marginBottom: 4 }}>STARTS IN</div>
          <div className="rt-num" style={{ fontSize: 30, lineHeight: 1, color: "#fff" }}>4h 12m</div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.66)", marginTop: 4 }}>Wed · 06:00 · Brandenburger Tor</div>
        </div>
        <div style={{
          width: 56, height: 56, borderRadius: 12, background: "var(--rt-orange)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          color: "#fff", flexShrink: 0,
        }}>
          <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 9, letterSpacing: "0.08em" }}>WED</div>
          <div className="rt-num" style={{ fontSize: 22, lineHeight: 1, marginTop: 2 }}>15</div>
        </div>
      </div>

      <div className="rt-label" style={{ marginTop: 24, marginBottom: 10, color: "var(--rt-text-3)" }}>HOST</div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Avatar size={48} seed={2} />
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 15 }}>Mira K.</span>
            <Icon.Crown size={14} style={{ color: "var(--rt-orange)" }} />
          </div>
          <div style={{ fontSize: 12, color: "var(--rt-text-2)" }}>4.9 ★ · 47 rides hosted</div>
        </div>
        <button className="rt-btn rt-btn-ghost" style={{ height: 36, padding: "0 14px", fontSize: 12 }}>Message</button>
      </div>

      <div className="rt-label" style={{ marginTop: 24, marginBottom: 8, color: "var(--rt-text-3)" }}>ABOUT THIS RIDE</div>
      <p style={{ fontSize: 14, lineHeight: 1.55, color: "var(--rt-text)", margin: 0 }}>
        Pre-work gravel session. Mostly forest paths through Grunewald, one café stop at Schlachtensee. Steady pace, no drops. Lights required.
      </p>

      <div className="rt-label" style={{ marginTop: 24, marginBottom: 12, color: "var(--rt-text-3)", display: "flex", justifyContent: "space-between" }}>
        <span>RIDERS · 7 / 12</span>
        <a style={{ color: "var(--rt-orange)", textTransform: "none", letterSpacing: 0, fontSize: 12 }}>View all →</a>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
        {[2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <Avatar size={40} seed={i} />
            <div style={{ fontSize: 10, fontFamily: "var(--rt-font-display)", fontWeight: 600, color: "var(--rt-text-2)" }}>
              {["Mira", "Jan", "Tom", "Sara", "Dee", "Eli"][i - 2]}
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14, height: 8, borderRadius: 99, background: "var(--rt-line)", overflow: "hidden" }}>
        <div style={{ width: "58%", height: "100%", background: "var(--rt-orange)", borderRadius: 99 }} />
      </div>
      <div style={{ marginTop: 6, fontSize: 11, color: "var(--rt-text-2)" }}>5 spots left · closes 1 hour before start</div>
    </div>
  </div>
);

export const LandPhone = ({
  screen,
  scale = 1,
}: { screen: ReactNode; scale?: number }) => {
  const dark = useDark();
  const W = 320, H = 690;
  return (
    <div style={{
      width: W * scale, height: H * scale, position: "relative",
      borderRadius: 46 * scale,
      background: dark ? "#0B0B0C" : "#fff",
      padding: 8 * scale,
      boxShadow: "0 0 0 9px #1a1a1a, 0 0 0 10px #2a2a2a, 0 40px 80px rgba(11,11,12,0.18), 0 10px 24px rgba(11,11,12,0.12)",
      transformOrigin: "top center",
    }}>
      <div style={{
        position: "absolute", top: 14 * scale, left: "50%", transform: "translateX(-50%)",
        zIndex: 30, width: 100 * scale, height: 26 * scale, borderRadius: 99, background: "#000",
      }} />
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, padding: `${14 * scale}px ${28 * scale}px 0`,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        zIndex: 25, color: dark ? "#fff" : "#000", pointerEvents: "none",
      }}>
        <span style={{ fontFamily: '-apple-system, "SF Pro", system-ui', fontSize: 13 * scale, fontWeight: 600 }}>9:41</span>
        <div style={{ width: 100 * scale }} />
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <svg width={16 * scale} height={10 * scale} viewBox="0 0 16 10">
            <rect y="6" width="3" height="4" rx="0.5" fill="currentColor" />
            <rect x="4" y="4" width="3" height="6" rx="0.5" fill="currentColor" />
            <rect x="8" y="2" width="3" height="8" rx="0.5" fill="currentColor" />
            <rect x="12" width="3" height="10" rx="0.5" fill="currentColor" />
          </svg>
          <svg width={22 * scale} height={10 * scale} viewBox="0 0 22 10">
            <rect x="0.5" y="0.5" width="19" height="9" rx="2.5" stroke="currentColor" fill="none" opacity="0.4" />
            <rect x="2" y="2" width="16" height="6" rx="1.5" fill="currentColor" />
            <rect x="20" y="3.5" width="1.5" height="3" rx="0.5" fill="currentColor" opacity="0.4" />
          </svg>
        </div>
      </div>
      <div className={dark ? "rt-dark" : ""} style={{
        width: "100%", height: "100%", borderRadius: 38 * scale, overflow: "hidden",
        background: "var(--rt-bg)", position: "relative",
      }}>
        {screen}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
          <TabBar active="home" />
        </div>
        <div style={{
          position: "absolute", bottom: 6 * scale, left: "50%", transform: "translateX(-50%)",
          width: 120 * scale, height: 4 * scale, borderRadius: 99,
          background: dark ? "#fff" : "#0B0B0C", opacity: 0.85, zIndex: 5,
        }} />
      </div>
    </div>
  );
};
