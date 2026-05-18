"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/Icons";
import {
  Avatar,
  AvatarStack,
  LiveBadge,
  Logo,
  PhotoPlaceholder,
} from "@/components/Shared";
import {
  LandPhone,
  ScreenHome,
  ScreenMap,
  ScreenRideDetail,
} from "@/components/PhoneScreens";
import { DarkContext, DarkToggle, useDark } from "@/components/Dark";
import { Reveal } from "@/components/Reveal";

const Container = ({
  children,
  style = {},
  narrow = false,
}: { children: ReactNode; style?: CSSProperties; narrow?: boolean }) => (
  <div style={{
    maxWidth: narrow ? 1080 : 1240, margin: "0 auto",
    padding: "0 28px", ...style,
  }}>{children}</div>
);

const SectionLabel = ({
  children,
  color = "var(--rt-orange)",
}: { children: ReactNode; color?: string }) => (
  <div className="rt-label" style={{ color, display: "inline-flex", alignItems: "center", gap: 8 }}>
    <span style={{
      display: "inline-block", width: 6, height: 6, background: color, borderRadius: 99,
    }} />
    {children}
  </div>
);

/* ── NAV ───────────────────────────────────────────── */
const LandNav = ({
  dark,
  onToggleDark,
}: { dark: boolean; onToggleDark: () => void }) => (
  <header style={{
    position: "sticky", top: 0, zIndex: 50,
    background: dark ? "rgba(11,11,12,0.78)" : "rgba(250,250,247,0.86)",
    backdropFilter: "saturate(140%) blur(14px)",
    borderBottom: "1px solid var(--rt-line)",
  }}>
    <Container style={{
      height: 68, display: "flex", alignItems: "center", justifyContent: "space-between",
    }}>
      <a href="#top" style={{ textDecoration: "none", display: "inline-flex" }}>
        <Logo size={18} />
      </a>
      <nav style={{ display: "flex", alignItems: "center", gap: 28 }} className="land-nav-links">
        {([
          ["Rides", "#live"],
          ["Cities", "#cities"],
          ["About", "#about"],
          ["Blog · coming soon", null],
        ] as [string, string | null][]).map(([l, h]) => (
          <a key={l} href={h || undefined} style={{
            fontFamily: "var(--rt-font-display)", fontWeight: 600, fontSize: 13,
            color: h ? "var(--rt-text)" : "var(--rt-text-3)",
            textDecoration: "none",
            cursor: h ? "pointer" : "default",
            letterSpacing: "-0.005em",
          }}>{l}</a>
        ))}
      </nav>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <DarkToggle dark={dark} onToggle={onToggleDark} />
        <a href="#waitlist" className="rt-btn rt-btn-primary" style={{
          height: 40, padding: "0 16px", fontSize: 13, boxShadow: "none",
          textDecoration: "none",
        }}>
          Get early access
        </a>
      </div>
    </Container>
  </header>
);

/* ── HERO ──────────────────────────────────────────── */
const LandHero = () => {
  const dark = useDark();
  const PlayIcon = ({ size = 14 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 4l14 8-14 8z" />
    </svg>
  );
  return (
    <section id="top" style={{ paddingTop: 72, paddingBottom: 60, position: "relative", overflow: "hidden" }}>
      <div className="rt-stripes-orange" aria-hidden style={{
        position: "absolute", top: 40, right: -100, width: 360, height: 360,
        opacity: 0.06, transform: "rotate(18deg)", pointerEvents: "none",
      }} />
      <Container>
        <div style={{
          display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 56, alignItems: "center",
        }} className="land-hero-grid">
          <div>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "var(--rt-surface)", border: "1px solid var(--rt-line)",
              borderRadius: 999, padding: "7px 12px 6px 8px",
              fontFamily: "var(--rt-font-display)", fontWeight: 600, fontSize: 12,
              color: "var(--rt-text-2)",
            }}>
              <span className="rt-pulse" style={{ width: 7, height: 7 }} />
              Live rides happening near you · Berlin, Hamburg, München
            </div>

            <h1 style={{
              fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "115%",
              fontSize: 88, lineHeight: 0.92, letterSpacing: "-0.04em",
              margin: "24px 0 0", color: "var(--rt-text)",
            }} className="land-hero-h1">
              Find your<br />
              <span style={{ color: "var(--rt-orange)" }}>peloton.</span>
            </h1>

            <p style={{
              margin: "24px 0 0", maxWidth: 480,
              fontFamily: "var(--rt-font-body)", fontSize: 17, lineHeight: 1.55,
              color: "var(--rt-text-2)",
            }}>
              RideTogether matches you with cyclists on your wavelength — same pace, same morning,
              same road. Show up, clip in, and let the city pull you forward.
            </p>

            <div style={{ marginTop: 28, display: "flex", gap: 12, flexWrap: "wrap" }}>
              <a href="#waitlist" className="rt-btn rt-btn-primary" style={{ textDecoration: "none" }}>
                Get early access <Icon.ArrowRight size={16} />
              </a>
              <a href="#live" className="rt-btn rt-btn-ghost" style={{
                textDecoration: "none", height: 52, padding: "0 22px",
                display: "inline-flex", alignItems: "center", gap: 10,
              }}>
                <span style={{
                  width: 32, height: 32, borderRadius: 999, background: "var(--rt-neon)",
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  color: "var(--rt-ink)", marginLeft: -6,
                }}>
                  <PlayIcon size={12} />
                </span>
                See live rides
              </a>
            </div>

            <div style={{
              marginTop: 56, display: "grid", gridTemplateColumns: "repeat(3, auto)",
              gap: 48, alignItems: "end",
            }} className="land-hero-stats">
              {[
                { n: "1,200+", l: "Rides per month" },
                { n: "5–200", l: "Km per ride" },
                { n: "4.8★", l: "On the App Store" },
              ].map((s) => (
                <div key={s.l}>
                  <div className="rt-num" style={{ fontSize: 44, lineHeight: 1, color: "var(--rt-text)" }}>
                    {s.n}
                  </div>
                  <div style={{
                    marginTop: 6, fontFamily: "var(--rt-font-display)", fontWeight: 600,
                    fontSize: 12, letterSpacing: "0.04em", color: "var(--rt-text-3)",
                    textTransform: "uppercase",
                  }}>
                    {s.l}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: "relative", minHeight: 700 }} className="land-hero-phone">
            <div aria-hidden style={{
              position: "absolute", top: "8%", left: "8%", right: "8%", bottom: "8%",
              background: "radial-gradient(circle at 50% 40%, rgba(255,77,26,0.18), transparent 60%)",
              filter: "blur(20px)",
            }} />
            <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
              <LandPhone screen={<ScreenHome />} />
            </div>

            <div style={{
              position: "absolute", bottom: 70, left: -10, zIndex: 5,
              background: "var(--rt-surface)", borderRadius: 14,
              boxShadow: "var(--rt-shadow-3)", border: "1px solid var(--rt-line)",
              padding: "12px 14px", display: "flex", alignItems: "center", gap: 12,
              minWidth: 240,
            }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, overflow: "hidden", flexShrink: 0 }}>
                <PhotoPlaceholder seed={0} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                  <LiveBadge>LIVE</LiveBadge>
                </div>
                <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 13 }}>
                  Sunrise gravel
                </div>
                <div style={{ fontFamily: "var(--rt-font-mono)", fontSize: 11, color: "var(--rt-text-3)" }}>
                  7 riders · 2.4 km away
                </div>
              </div>
            </div>

            <div style={{
              position: "absolute", top: 56, right: -8, zIndex: 5,
              background: dark ? "var(--rt-surface-2)" : "var(--rt-ink)",
              color: "#fff", borderRadius: 14,
              boxShadow: "var(--rt-shadow-3)",
              padding: "14px 16px",
              transform: "rotate(3deg)",
              border: dark ? "1px solid var(--rt-line)" : "1px solid var(--rt-ink-3)",
            }}>
              <div style={{
                fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 10,
                letterSpacing: "0.08em", color: "var(--rt-neon)", textTransform: "uppercase",
              }}>
                Your week
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 2 }}>
                <span className="rt-num" style={{ fontSize: 32 }}>184</span>
                <span style={{ fontSize: 11, opacity: 0.7, fontFamily: "var(--rt-font-mono)" }}>KM</span>
              </div>
              <div style={{
                fontFamily: "var(--rt-font-mono)", fontSize: 10, opacity: 0.55, marginTop: 2,
                letterSpacing: "0.08em",
              }}>
                +12% vs last
              </div>
            </div>
          </div>
        </div>
      </Container>

      <div style={{ textAlign: "center", marginTop: 40, color: "var(--rt-text-3)" }}>
        <Icon.ChevronDown size={20} style={{ animation: "rt-bounce 2s ease-in-out infinite" }} />
      </div>
    </section>
  );
};

/* ── FEATURES ──────────────────────────────────────── */
const LandFeatures = () => {
  const features = [
    { icon: Icon.Pin, title: "Rides near you, right now", body: "See what is rolling out within 5 km — sunrise gravel, after-work tempo, weekend long days. Filter by pace, surface, or distance." },
    { icon: Icon.TrendingUp, title: "Pace-matched, no surprises", body: "Every ride lists km/h, elevation and surface up front. No drops, no ego climbs — unless that is the ride." },
    { icon: Icon.Users, title: "Every level, every road", body: "Coffee spin at 20 km/h or 100 km gravel at 28+. Casual or club. The feed adapts to who you are this season." },
    { icon: Icon.Calendar, title: "No streaks, no guilt", body: "Skip a week, skip a season. The rides keep coming and the door is always open — that is the whole idea." },
  ];
  return (
    <section id="about" style={{ padding: "96px 0", background: "var(--rt-surface)" }}>
      <Container>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 56, alignItems: "end" }} className="land-feat-head">
          <div>
            <SectionLabel>▸ Why RideTogether</SectionLabel>
            <h2 style={{
              fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "110%",
              fontSize: 56, lineHeight: 1, letterSpacing: "-0.035em",
              margin: "18px 0 0", color: "var(--rt-text)", textWrap: "pretty",
            }} className="land-h2">
              Built for the<br />way you already ride.
            </h2>
          </div>
          <p style={{
            fontFamily: "var(--rt-font-body)", fontSize: 16, lineHeight: 1.6,
            color: "var(--rt-text-2)", maxWidth: 520, justifySelf: "end",
            margin: 0,
          }}>
            Cycling is a social sport that is hard to organise. We made the boring part — finding the
            ride, the riders, the pace — into one tap. The rest is wind, asphalt and good legs.
          </p>
        </div>

        <div style={{
          marginTop: 64,
          display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 0,
          borderTop: "1px solid var(--rt-line)",
          borderLeft: "1px solid var(--rt-line)",
        }} className="land-feat-grid">
          {features.map((f, i) => {
            const I = f.icon;
            return (
              <div key={f.title} style={{
                padding: "36px 28px 40px",
                borderRight: "1px solid var(--rt-line)",
                borderBottom: "1px solid var(--rt-line)",
                display: "flex", flexDirection: "column", gap: 14,
                background: "var(--rt-surface)",
                position: "relative",
              }}>
                <div className="rt-num" style={{ fontSize: 14, color: "var(--rt-text-3)", letterSpacing: "0.06em" }}>
                  0{i + 1}
                </div>
                <div style={{
                  width: 48, height: 48, borderRadius: 12, background: "var(--rt-bg)",
                  border: "1px solid var(--rt-line)", display: "inline-flex",
                  alignItems: "center", justifyContent: "center", color: "var(--rt-orange)",
                }}>
                  <I size={22} />
                </div>
                <div style={{
                  fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 19,
                  letterSpacing: "-0.015em", lineHeight: 1.15, color: "var(--rt-text)",
                }}>
                  {f.title}
                </div>
                <div style={{
                  fontFamily: "var(--rt-font-body)", fontSize: 14, lineHeight: 1.55,
                  color: "var(--rt-text-2)",
                }}>
                  {f.body}
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
};

/* ── LIVE NOW ──────────────────────────────────────── */
type LiveRide = {
  seed: number;
  title: string;
  loc: string;
  km: number;
  elev: number;
  pace: string;
  timeNum: string;
  day: string;
  joined: number;
  cap: number;
  type: string;
  live: boolean;
  host: string;
};

const LIVE_RIDES: LiveRide[] = [
  { seed: 0, title: "Sunrise gravel push", loc: "Berliner Forst", km: 68, elev: 420, pace: "24–28", timeNum: "06:00", day: "TOMORROW", joined: 7, cap: 12, type: "GRAVEL", live: true, host: "Mara K." },
  { seed: 1, title: "Tempo after-work loop", loc: "Grunewald → Wannsee", km: 42, elev: 180, pace: "28–32", timeNum: "18:30", day: "TODAY", joined: 4, cap: 8, type: "ROAD", live: true, host: "Jonas L." },
  { seed: 4, title: "Coffee ride · social", loc: "Kreuzberg loop", km: 22, elev: 60, pace: "20–22", timeNum: "09:30", day: "SAT", joined: 11, cap: 20, type: "CASUAL", live: false, host: "Sara A." },
  { seed: 3, title: "Spreewald long day", loc: "Lübbenau", km: 142, elev: 380, pace: "26–30", timeNum: "07:00", day: "SUN", joined: 6, cap: 15, type: "ROAD", live: false, host: "Tom R." },
];

const LandLiveNow = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = LIVE_RIDES[activeIdx];
  const dark = useDark();

  return (
    <section id="live" style={{ padding: "96px 0", background: "var(--rt-bg)" }}>
      <Container>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 56, alignItems: "end" }} className="land-feat-head">
          <div>
            <SectionLabel color="var(--rt-neon-deep)">
              <span className="rt-pulse" style={{ width: 7, height: 7, background: "var(--rt-neon-deep)" }} />
              Live right now
            </SectionLabel>
            <h2 style={{
              fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "110%",
              fontSize: 56, lineHeight: 1, letterSpacing: "-0.035em",
              margin: "18px 0 0", color: "var(--rt-text)",
            }} className="land-h2">
              What a Tuesday<br />looks like.
            </h2>
          </div>
          <p style={{
            fontFamily: "var(--rt-font-body)", fontSize: 16, lineHeight: 1.6,
            color: "var(--rt-text-2)", maxWidth: 520, justifySelf: "end", margin: 0,
          }}>
            A sample of rides happening near Berlin in the next 24 hours. Tap one and you will
            see who is going, the route, the cafés along the way.
          </p>
        </div>

        <div style={{
          marginTop: 56,
          background: "var(--rt-surface)",
          border: "1px solid var(--rt-line)",
          borderRadius: 24, overflow: "hidden",
          display: "grid", gridTemplateColumns: "1.05fr 1fr",
        }} className="land-live-grid">
          <div style={{ padding: 12, borderRight: "1px solid var(--rt-line)" }}>
            <div style={{
              padding: "8px 12px 14px", display: "flex", justifyContent: "space-between",
              alignItems: "baseline",
            }}>
              <div className="rt-label" style={{ color: "var(--rt-text-3)" }}>
                ▸ {LIVE_RIDES.length} rides near you
              </div>
              <a style={{
                fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 12,
                color: "var(--rt-orange)", cursor: "pointer",
              }}>All in Berlin →</a>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {LIVE_RIDES.map((r, i) => {
                const isActive = i === activeIdx;
                return (
                  <button key={i} onClick={() => setActiveIdx(i)} style={{
                    background: isActive ? "var(--rt-orange-soft)" : "transparent",
                    border: "none", cursor: "pointer", textAlign: "left",
                    borderRadius: 14, padding: "12px 12px",
                    display: "flex", alignItems: "center", gap: 14, width: "100%",
                    transition: "background .12s ease",
                  }}
                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = "var(--rt-bg)"; }}
                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = "transparent"; }}>
                    <div style={{
                      width: 52, height: 52, borderRadius: 12, overflow: "hidden", flexShrink: 0,
                      position: "relative",
                    }}>
                      <PhotoPlaceholder seed={r.seed} />
                      {r.live && (
                        <span style={{
                          position: "absolute", top: 4, left: 4,
                          width: 8, height: 8, borderRadius: 99, background: "var(--rt-neon)",
                          boxShadow: "0 0 0 2px rgba(0,0,0,0.4)",
                        }} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <span className="rt-chip rt-chip-line" style={{ fontSize: 9, padding: "2px 6px" }}>
                          {r.type}
                        </span>
                        <span style={{
                          fontFamily: "var(--rt-font-mono)", fontSize: 10, color: "var(--rt-text-3)",
                          letterSpacing: "0.06em",
                        }}>
                          {r.timeNum} · {r.day}
                        </span>
                      </div>
                      <div style={{
                        fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 15,
                        letterSpacing: "-0.01em", color: "var(--rt-text)",
                      }}>
                        {r.title}
                      </div>
                      <div style={{
                        fontFamily: "var(--rt-font-body)", fontSize: 12,
                        color: "var(--rt-text-2)", marginTop: 2,
                      }}>
                        {r.loc} · {r.km} km
                      </div>
                    </div>
                    <div style={{
                      width: 36, height: 36, borderRadius: 99,
                      background: isActive ? "var(--rt-orange)" : (dark ? "var(--rt-surface-2)" : "var(--rt-ink)"),
                      color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0,
                      border: dark && !isActive ? "1px solid var(--rt-line-strong)" : "none",
                    }}>
                      <Icon.ArrowUpRight size={16} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ position: "relative", minHeight: 460 }}>
            <div style={{ position: "relative", height: 220 }}>
              <PhotoPlaceholder seed={active.seed} label={`${active.loc.toUpperCase()} · 52.5N`} />
              <div style={{
                position: "absolute", inset: 0,
                background: "linear-gradient(180deg, rgba(0,0,0,0.0) 50%, rgba(0,0,0,0.55) 100%)",
              }} />
              <div style={{ position: "absolute", top: 16, left: 16, display: "flex", gap: 8 }}>
                {active.live && <LiveBadge>FILLING FAST</LiveBadge>}
                <span className="rt-chip rt-chip-ink"><Icon.Mountain size={11} /> {active.type}</span>
              </div>
              <div style={{
                position: "absolute", bottom: 14, left: 16, right: 16,
                display: "flex", justifyContent: "space-between", alignItems: "flex-end",
              }}>
                <div style={{
                  color: "#fff", fontFamily: "var(--rt-font-display)", fontWeight: 800,
                  fontStretch: "110%", fontSize: 26, letterSpacing: "-0.02em", lineHeight: 1.05,
                }}>
                  {active.title}
                </div>
                <div className="rt-num" style={{ fontSize: 30, color: "var(--rt-neon)", lineHeight: 1 }}>
                  {active.timeNum}
                </div>
              </div>
            </div>

            <div style={{ padding: "20px 24px 24px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--rt-text-2)" }}>
                <Icon.Pin size={14} />
                <span style={{ fontSize: 13 }}>{active.loc}</span>
                <span style={{ color: "var(--rt-text-3)" }}>·</span>
                <span style={{ fontSize: 13 }}>{active.day === "TOMORROW" || active.day === "TODAY" ? active.day.toLowerCase() : active.day}</span>
              </div>

              <div style={{
                marginTop: 18, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 0,
                borderRadius: 12, overflow: "hidden", border: "1px solid var(--rt-line)",
              }}>
                {[
                  { l: "Distance", v: active.km, u: "KM" },
                  { l: "Pace", v: active.pace, u: "KM/H" },
                  { l: "Climbing", v: active.elev, u: "M ↑" },
                ].map((s, i) => (
                  <div key={s.l} style={{
                    padding: "12px 14px",
                    borderLeft: i > 0 ? "1px solid var(--rt-line)" : "none",
                    background: "var(--rt-bg)",
                  }}>
                    <div style={{
                      fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 10,
                      letterSpacing: "0.08em", color: "var(--rt-text-3)", textTransform: "uppercase",
                    }}>{s.l}</div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 3, marginTop: 4 }}>
                      <span className="rt-num" style={{ fontSize: 22, color: "var(--rt-text)" }}>{s.v}</span>
                      <span style={{
                        fontFamily: "var(--rt-font-mono)", fontSize: 10, color: "var(--rt-text-3)",
                      }}>{s.u}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between",
                paddingTop: 16, borderTop: "1px solid var(--rt-line)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <AvatarStack count={3} size={28} more={Math.max(0, active.joined - 3)} />
                  <div>
                    <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 13, color: "var(--rt-text)" }}>
                      {active.joined} / {active.cap} riders
                    </div>
                    <div style={{ fontSize: 11, color: "var(--rt-text-3)" }}>
                      Hosted by {active.host}
                    </div>
                  </div>
                </div>
                <button className="rt-btn rt-btn-primary" style={{
                  height: 44, padding: "0 18px", fontSize: 13, boxShadow: "none",
                }}>
                  Join ride <Icon.ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

/* ── APP SHOWCASE ──────────────────────────────────── */
const LandAppShowcase = () => (
  <section id="cities" style={{ padding: "96px 0 80px", background: "var(--rt-surface)" }}>
    <Container>
      <div style={{ textAlign: "center", maxWidth: 720, margin: "0 auto" }}>
        <SectionLabel>▸ The app</SectionLabel>
        <h2 style={{
          fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "110%",
          fontSize: 56, lineHeight: 1, letterSpacing: "-0.035em",
          margin: "18px 0 0", color: "var(--rt-text)",
        }} className="land-h2">
          Everything you need —<br />
          <span style={{ color: "var(--rt-orange)" }}>nothing you don&rsquo;t.</span>
        </h2>
        <p style={{
          fontFamily: "var(--rt-font-body)", fontSize: 16, lineHeight: 1.55,
          color: "var(--rt-text-2)", margin: "20px auto 0", maxWidth: 540,
        }}>
          A feed, a map, a ride. No social graph to maintain, no streaks to break, no leaderboards
          to climb. Just rides — happening, near you, soon.
        </p>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8, marginTop: 18,
          padding: "6px 12px 6px 10px", borderRadius: 999,
          background: "var(--rt-bg)", border: "1px solid var(--rt-line)",
          fontFamily: "var(--rt-font-mono)", fontSize: 11, color: "var(--rt-text-2)",
          letterSpacing: "0.04em",
        }}>
          <span style={{
            display: "inline-flex", borderRadius: 99, overflow: "hidden",
            border: "1px solid var(--rt-line-strong)",
          }}>
            <span style={{ width: 10, height: 14, background: "#FAFAF7" }} />
            <span style={{ width: 10, height: 14, background: "#0B0B0C" }} />
          </span>
          Light &amp; dark — same palette, web and app
        </div>
      </div>

      <div style={{
        marginTop: 72, display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
        gap: 32, alignItems: "start", justifyItems: "center",
      }} className="land-phones-row">
        {[
          { label: "Discover · Home", screen: <ScreenHome />, scale: 0.86 },
          { label: "Live map", screen: <ScreenMap />, scale: 0.86 },
          { label: "Ride detail", screen: <ScreenRideDetail />, scale: 0.86 },
        ].map((p, i) => (
          <div key={p.label} style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 22,
            transform: i === 1 ? "translateY(-22px)" : "none",
          }}>
            <div style={{ transform: `scale(${p.scale})`, transformOrigin: "top center", height: 600 }}>
              <LandPhone screen={p.screen} scale={1} />
            </div>
            <div style={{ textAlign: "center" }}>
              <div className="rt-num" style={{ fontSize: 18, color: "var(--rt-orange)" }}>
                0{i + 1}
              </div>
              <div style={{
                fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 15,
                marginTop: 2, color: "var(--rt-text)",
              }}>
                {p.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 80, paddingTop: 40, borderTop: "1px solid var(--rt-line)",
        display: "grid", gridTemplateColumns: "0.8fr 2fr", gap: 40, alignItems: "center",
      }} className="land-cities-strip">
        <div className="rt-label" style={{ color: "var(--rt-text-3)" }}>▸ ROLLING OUT IN</div>
        <div style={{
          display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center",
          fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "110%",
          fontSize: 28, letterSpacing: "-0.02em",
        }}>
          {([
            ["Berlin", true],
            ["Hamburg", true],
            ["München", true],
            ["Frankfurt", false],
            ["Köln", false],
            ["Amsterdam", false],
            ["Wien", false],
          ] as [string, boolean][]).map(([c, live]) => (
            <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: live ? "var(--rt-text)" : "var(--rt-text-3)" }}>{c}</span>
              {live ? (
                <span style={{
                  fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 10,
                  letterSpacing: "0.08em", color: "var(--rt-neon-deep)",
                  background: "var(--rt-neon-soft)", padding: "3px 6px", borderRadius: 4,
                }}>● LIVE</span>
              ) : (
                <span style={{
                  fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 10,
                  letterSpacing: "0.08em", color: "var(--rt-text-3)",
                  border: "1px solid var(--rt-line-strong)", padding: "3px 6px", borderRadius: 4,
                }}>SOON</span>
              )}
            </span>
          ))}
        </div>
      </div>
    </Container>
  </section>
);

/* ── TESTIMONIAL ───────────────────────────────────── */
const LandTestimonial = () => {
  const dark = useDark();
  return (
  <section style={{
    padding: "96px 0",
    background: dark ? "var(--rt-surface-2)" : "var(--rt-ink)",
    color: "#fff", position: "relative", overflow: "hidden",
    borderTop: dark ? "1px solid var(--rt-line)" : "none",
    borderBottom: dark ? "1px solid var(--rt-line)" : "none",
  }}>
    <div className="rt-stripes-orange" aria-hidden style={{
      position: "absolute", top: -60, left: -60, width: 320, height: 320,
      opacity: 0.14, transform: "rotate(-12deg)",
    }} />
    <Container>
      <div style={{ display: "grid", gridTemplateColumns: "0.9fr 1.1fr", gap: 60, alignItems: "center" }} className="land-feat-head">
        <div>
          <SectionLabel color="var(--rt-neon)">▸ FROM RIDERS</SectionLabel>
          <div style={{
            fontFamily: "var(--rt-font-display)", fontWeight: 700, fontStretch: "110%",
            fontSize: 40, lineHeight: 1.05, letterSpacing: "-0.025em",
            margin: "22px 0 0",
          }}>
            &ldquo;Used to spend Sunday morning texting six friends to see who&rsquo;s in.
            Now I open the app at 7:00 and I&rsquo;m clipped in by 7:30. Five new ride
            partners this spring.&rdquo;
          </div>
          <div style={{ marginTop: 28, display: "flex", alignItems: "center", gap: 12 }}>
            <Avatar size={44} seed={1} />
            <div>
              <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 700, fontSize: 15 }}>
                Jonas L.
              </div>
              <div style={{ fontFamily: "var(--rt-font-mono)", fontSize: 11, color: "rgba(255,255,255,0.55)", letterSpacing: "0.06em" }}>
                BERLIN · ROAD · 6,400 KM / YR
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 20 }}>
          {[
            { n: "94%", l: "Of riders find a match within 24h" },
            { n: "2.4 km", l: "Median distance from rider to ride start" },
            { n: "11 min", l: "Average time to fill a ride" },
            { n: "0", l: "Streaks. Leaderboards. Notifications." },
          ].map((s) => (
            <div key={s.l} style={{
              padding: "24px 22px",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.10)",
              borderRadius: 16,
            }}>
              <div className="rt-num" style={{ fontSize: 44, color: "var(--rt-orange)", lineHeight: 1 }}>{s.n}</div>
              <div style={{
                marginTop: 10, fontFamily: "var(--rt-font-body)", fontSize: 13,
                color: "rgba(255,255,255,0.7)", lineHeight: 1.45,
              }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </Container>
  </section>
  );
};

/* ── WAITLIST ──────────────────────────────────────── */
const LandWaitlist = () => {
  const [submitted, setSubmitted] = useState(false);
  return (
    <section id="waitlist" style={{ padding: "120px 0 96px", background: "var(--rt-bg)" }}>
      <Container narrow>
        <div style={{
          background: "var(--rt-surface)", border: "1px solid var(--rt-line)",
          borderRadius: 28, padding: "64px 72px",
          position: "relative", overflow: "hidden",
        }} className="land-waitlist-card">
          <svg aria-hidden style={{
            position: "absolute", top: -20, right: -20, opacity: 0.06,
          }} width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="var(--rt-orange)" strokeWidth="1.5">
            <path d="M2 12L8 6M2 12L8 18M10 12L16 6M10 12L16 18M18 12L22 12" />
          </svg>

          <div style={{ position: "relative", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, alignItems: "center" }} className="land-waitlist-grid">
            <div>
              <SectionLabel>▸ Early access</SectionLabel>
              <h2 style={{
                fontFamily: "var(--rt-font-display)", fontWeight: 800, fontStretch: "115%",
                fontSize: 48, lineHeight: 1, letterSpacing: "-0.035em",
                margin: "18px 0 0", color: "var(--rt-text)",
              }} className="land-h3">
                Save a spot.<br />
                <span style={{ color: "var(--rt-orange)" }}>Find your peloton.</span>
              </h2>
              <p style={{
                marginTop: 18, fontFamily: "var(--rt-font-body)", fontSize: 15, lineHeight: 1.55,
                color: "var(--rt-text-2)", maxWidth: 380,
              }}>
                Early riders get the iOS beta this summer, first dibs on new cities, and
                a hand-stitched bar tape on the house.
              </p>
            </div>

            <div>
              {submitted ? (
                <div style={{
                  background: "var(--rt-neon-soft)", border: "1.5px solid var(--rt-neon-deep)",
                  borderRadius: 16, padding: "28px 28px",
                  display: "flex", alignItems: "center", gap: 16,
                }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 99, background: "var(--rt-neon)",
                    color: "var(--rt-ink)", display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <Icon.Check size={22} />
                  </div>
                  <div>
                    <div style={{ fontFamily: "var(--rt-font-display)", fontWeight: 800, fontSize: 18, color: "var(--rt-text)" }}>
                      You&rsquo;re in.
                    </div>
                    <div style={{ fontSize: 13, color: "var(--rt-text-2)", marginTop: 4 }}>
                      We&rsquo;ll send beta access when your city opens up.
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }}
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{
                    display: "flex", alignItems: "center", gap: 8,
                    background: "var(--rt-bg)", borderRadius: 999, padding: 6,
                    border: "1.5px solid var(--rt-line)",
                  }}>
                    <input
                      required type="email" placeholder="your@email.com"
                      style={{
                        flex: 1, background: "transparent", border: "none", outline: "none",
                        padding: "0 18px", height: 50, fontSize: 15,
                        fontFamily: "var(--rt-font-body)", color: "var(--rt-text)",
                      }} />
                    <button type="submit" className="rt-btn rt-btn-primary" style={{
                      height: 46, padding: "0 22px", fontSize: 14, boxShadow: "none",
                    }}>
                      Join waitlist <Icon.ArrowRight size={14} />
                    </button>
                  </div>
                  <div style={{
                    display: "flex", gap: 16, flexWrap: "wrap", marginTop: 4,
                    fontFamily: "var(--rt-font-mono)", fontSize: 11, color: "var(--rt-text-3)",
                    letterSpacing: "0.04em",
                  }}>
                    <span>· No spam</span>
                    <span>· Unsubscribe anytime</span>
                    <span>· iOS first, Android Q4</span>
                  </div>
                </form>
              )}

              <div style={{ marginTop: 22, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <span className="rt-chip rt-chip-line">Berlin</span>
                <span className="rt-chip rt-chip-line">Road</span>
                <span className="rt-chip rt-chip-line">Gravel</span>
                <span className="rt-chip rt-chip-line">22–28 km/h</span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

/* ── FOOTER ────────────────────────────────────────── */
const LandFooter = () => {
  const dark = useDark();
  const cols = [
    { title: "Product", items: ["Rides", "Live map", "Hosts", "Pricing · coming soon", "Roadmap"] },
    { title: "Company", items: ["About", "Riders", "Press · coming soon", "Careers · coming soon", "Contact"] },
    { title: "Help", items: ["FAQ · coming soon", "Support · coming soon", "Safety", "Terms", "Privacy"] },
  ];
  return (
    <footer style={{ background: "var(--rt-bg)", borderTop: "1px solid var(--rt-line)", paddingTop: 72, paddingBottom: 36 }}>
      <Container>
        <div style={{
          display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr 1.2fr", gap: 40,
        }} className="land-foot-grid">
          <div>
            <Logo size={20} />
            <p style={{
              marginTop: 16, maxWidth: 320, fontFamily: "var(--rt-font-body)", fontSize: 13,
              lineHeight: 1.55, color: "var(--rt-text-2)",
            }}>
              RideTogether is a group-ride app for cyclists. Built in Berlin, rolling out across
              Europe. Drop your wheel in any paceline that matches.
            </p>
          </div>
          {cols.map((col) => (
            <div key={col.title}>
              <div className="rt-label" style={{ color: "var(--rt-text-3)", marginBottom: 14 }}>
                {col.title}
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                {col.items.map((it) => (
                  <li key={it}>
                    <a style={{
                      fontFamily: "var(--rt-font-display)", fontWeight: 500, fontSize: 13,
                      color: it.includes("coming soon") ? "var(--rt-text-3)" : "var(--rt-text)",
                      textDecoration: "none", cursor: it.includes("coming soon") ? "default" : "pointer",
                    }}>{it}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <div className="rt-label" style={{ color: "var(--rt-text-3)", marginBottom: 14 }}>
              Get the app
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { l1: "Download on the", l2: "App Store" },
                { l1: "Available on", l2: "Google Play · Q4" },
              ].map((s, i) => (
                <a key={i} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 16px", borderRadius: 12,
                  background: dark ? "var(--rt-surface-2)" : "var(--rt-ink)",
                  border: dark ? "1px solid var(--rt-line)" : "1px solid transparent",
                  color: "#fff", cursor: "pointer",
                  textDecoration: "none",
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    {i === 0 ? (
                      <path d="M17.5 12.5c0-2.5 2-3.7 2.1-3.8-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.5 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.7c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.5-1-2.5-3.8zM15 4.8c.7-.8 1.1-2 1-3.1-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.8-1.4z" />
                    ) : (
                      <path d="M3 20.5v-17c0-.7.4-1.4 1-1.7L13.7 11 4 21.2c-.6-.3-1-1-1-1.7zm14.4-8.2L14.6 11 6.5 2.9 17 8.8c1.4.8 1.4 2.8.4 3.5zM4 22.3l9.7-10.1 2.8 2.8L6 22.9c-.6.3-1.4.2-2-0.6zM21.4 13.6l-2.8 1.6-3-3 3-3 2.8 1.6c1.3.7 1.3 2.2 0 2.8z" />
                    )}
                  </svg>
                  <div>
                    <div style={{ fontSize: 9, opacity: 0.7, letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "var(--rt-font-display)", fontWeight: 600 }}>
                      {s.l1}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "var(--rt-font-display)" }}>
                      {s.l2}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div style={{
          marginTop: 56, paddingTop: 24, borderTop: "1px solid var(--rt-line)",
          display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16,
          fontFamily: "var(--rt-font-mono)", fontSize: 11, color: "var(--rt-text-3)",
          letterSpacing: "0.04em",
        }} className="land-foot-bottom">
          <div>© 2026 RIDETOGETHER · BUILT IN BERLIN</div>
          <div style={{ display: "flex", gap: 16 }}>
            <span>Made for cyclists, by cyclists</span>
            <span>·</span>
            <span>v0.9 BETA</span>
          </div>
        </div>
      </Container>
    </footer>
  );
};

/* ── ROOT ──────────────────────────────────────────── */
export default function LandingPage() {
  const [dark, setDark] = useState<boolean>(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const fromDom = document.documentElement.classList.contains("rt-dark");
    setDark(fromDom);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try { localStorage.setItem("rt-landing-dark", dark ? "1" : "0"); } catch {}
    document.documentElement.classList.toggle("rt-dark", dark);
    document.documentElement.style.background = dark ? "#0B0B0C" : "#FAFAF7";
    document.body.style.background = dark ? "#0B0B0C" : "#FAFAF7";
  }, [dark, mounted]);

  return (
    <DarkContext.Provider value={dark}>
      <div className={dark ? "rt-dark" : ""} style={{
        background: "var(--rt-bg)", color: "var(--rt-text)",
        fontFamily: "var(--rt-font-body)",
        minHeight: "100vh",
        transition: "background .2s ease, color .2s ease",
      }}>
        <LandNav dark={dark} onToggleDark={() => setDark((d) => !d)} />
        <LandHero />
        <Reveal><LandFeatures /></Reveal>
        <Reveal><LandLiveNow /></Reveal>
        <Reveal><LandAppShowcase /></Reveal>
        <Reveal><LandTestimonial /></Reveal>
        <Reveal><LandWaitlist /></Reveal>
        <Reveal><LandFooter /></Reveal>
      </div>
    </DarkContext.Provider>
  );
}
