"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LandingIntro } from "@/components/landing/LandingIntro";
import { LandingWordmark } from "@/components/landing/LandingWordmark";
import { SiteFooter, SiteNav } from "@/components/layout/SiteNav";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const DOT_COLORS = ["#7eb6ff", "#8fd4c8", "#f2c14e", "#f08a7a", "#9aa7ff", "#6ec8f0"];

function AmbientField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let width = 0;
    let height = 0;
    const dots = Array.from({ length: 72 }, (_, index) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + (index % 5) * 0.35,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: (Math.random() - 0.5) * 0.00014,
      color: DOT_COLORS[index % DOT_COLORS.length],
      a: 0.18 + (index % 4) * 0.06,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const dot of dots) {
        if (!reduce) {
          dot.x += dot.vx;
          dot.y += dot.vy;
          if (dot.x < -0.02) dot.x = 1.02;
          if (dot.x > 1.02) dot.x = -0.02;
          if (dot.y < -0.02) dot.y = 1.02;
          if (dot.y > 1.02) dot.y = -0.02;
        }
        ctx.beginPath();
        ctx.fillStyle = dot.color;
        ctx.globalAlpha = dot.a;
        ctx.arc(dot.x * width, dot.y * height, dot.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduce) frame = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} className="lift-field" aria-hidden />;
}

function LiftWindowBar({ title, traffic = false }: { title: string; traffic?: boolean }) {
  return (
    <div className="lift-stage-bar">
      {traffic ? (
        <>
          <span className="lift-traffic lift-traffic-close" />
          <span className="lift-traffic lift-traffic-min" />
          <span className="lift-traffic lift-traffic-max" />
        </>
      ) : null}
      <em>{title}</em>
    </div>
  );
}

export default function LandingPage() {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [intro, setIntro] = useState<"play" | "zoom" | "done">("play");
  const finishIntro = useCallback(() => {
    try {
      window.sessionStorage.setItem("axiom_intro_seen", "1");
    } catch {
      // Ignore private-mode storage failures.
    }
    setIntro("done");
  }, []);
  const zoomIntro = useCallback(() => setIntro("zoom"), []);

  useLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem("axiom_intro_seen") === "1") setIntro("done");
    } catch {
      // Ignore private-mode storage failures.
    }
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onMove = (event: PointerEvent) => {
      const x = event.clientX / Math.max(window.innerWidth, 1);
      const y = event.clientY / Math.max(window.innerHeight, 1);
      root.style.setProperty("--lift-px", x.toFixed(4));
      root.style.setProperty("--lift-py", y.toFixed(4));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  const tools = [
    {
      kicker: "AI TUTOR",
      title: t("landing.tutorTitle"),
      body: t("landing.tutorBody"),
      href: "/tutor",
      action: t("landing.tutorAction"),
    },
    {
      kicker: "PROBLEM SOLVER",
      title: t("landing.solverTitle"),
      body: t("landing.solverBody"),
      href: "/solver",
      action: t("landing.solverAction"),
    },
    {
      kicker: "AXIOM COMMUNITY",
      title: t("nav.community"),
      body: t("landing.communityBody"),
      href: "/tongjie",
      action: t("landing.communityAction"),
    },
  ];
  const steps = [
    { title: t("landing.step1"), text: t("landing.step1Body") },
    { title: t("landing.step2"), text: t("landing.step2Body") },
    { title: t("landing.step3"), text: t("landing.step3Body") },
  ];

  return (
    <>
      <noscript>
        <style>{`.lift-intro{display:none!important}.landing-lift.is-intro-pending{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      {intro !== "done" ? <LandingIntro onZoom={zoomIntro} onDone={finishIntro} /> : null}
    <div
      ref={rootRef}
      className={cn(
        "landing-lift min-h-dvh",
        intro === "play" && "is-intro-pending",
        intro === "zoom" && "is-intro-zoom"
      )}
    >
      <div className="lift-ambient-shift" aria-hidden>
        <div className="lift-ambient" />
        <div className="lift-ambient lift-ambient-b" />
      </div>
      <AmbientField />
      <SiteNav />

      <main>
        <section className="lift-hero">
          <div className="lift-hero-inner">
            <Link href="/tongjie" className="lift-pill">
              <span className="lift-pill-mark" aria-hidden />
              <span>{t("landing.pill")}</span>
              <span className="lift-pill-arrow" aria-hidden>
                →
              </span>
            </Link>
            <h1 className="lift-headline">
              {t("landing.headline1")}
              <br />
              {t("landing.headline2")}
            </h1>
            <div className="lift-actions">
              <Link href="/login?next=/tutor" className="lift-btn-primary">
                {t("nav.startLearning")}
              </Link>
              <Link href="/solver" className="lift-btn-quiet">
                {t("landing.solveOne")}
              </Link>
            </div>
            <p className="lift-note">{t("landing.freeNote")}</p>
          </div>
        </section>

        <section className="lift-stage-wrap">
          <div className="lift-stage">
            <LiftWindowBar title="AXIOM" traffic />
            <div className="lift-stage-grid">
              <aside className="lift-stage-side">
                <p>{t("landing.learn")}</p>
                <ul>
                  <li className="is-current">{t("nav.tutor")}</li>
                  <li>{t("nav.solver")}</li>
                  <li>{t("nav.overview")}</li>
                  <li>{t("nav.community")}</li>
                </ul>
              </aside>
              <div className="lift-stage-main">
                <p className="lift-kicker">AI TUTOR</p>
                <p className="lift-stage-prompt">{t("landing.demoPrompt")}</p>
                <div className="lift-stage-stack">
                  <div>{t("landing.demoReply")}</div>
                  <div>{t("landing.demoHint1")}</div>
                  <div className="is-strong">{t("landing.demoHint2")}</div>
                </div>
              </div>
              <div className="lift-stage-meta">
                <div>
                  <p className="lift-kicker">SOLVER</p>
                  <ol>
                    <li>{t("landing.demoStep1")}</li>
                    <li>{t("landing.demoStep2")}</li>
                    <li className="is-strong">{t("landing.demoStep3")}</li>
                  </ol>
                </div>
                <div>
                  <p className="lift-kicker">COMMUNITY</p>
                  <ul>
                    <li>{t("landing.demoPost1")}</li>
                    <li>{t("landing.demoPost2")}</li>
                    <li>{t("landing.demoPost3")}</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="product" className="lift-section">
          <div className="lift-section-inner">
            <h2>{t("landing.toolsTitle")}</h2>
            <p className="lift-lead">{t("landing.toolsLead")}</p>
            <div className="lift-cards">
              {tools.map((item) => (
                <Link key={item.title} href={item.href} className="lift-card lift-window">
                  <LiftWindowBar title={item.kicker} />
                  <div className="lift-window-body">
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                    <span className="lift-card-action">{item.action}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="lift-section">
          <div className="lift-section-inner">
            <p className="lift-kicker">Understand. Adapt. Evolve.</p>
            <h2>{t("landing.stepsTitle")}</h2>
            <ol className="lift-cards lift-steps">
              {steps.map((step, index) => (
                <li key={step.title} className="lift-card lift-window">
                  <LiftWindowBar title={`0${index + 1}`} />
                  <div className="lift-window-body">
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lift-section">
          <div className="lift-section-inner">
            <div className="lift-cta lift-window">
              <LiftWindowBar title="AXIOM" />
              <div className="lift-window-body lift-cta-body">
                <h2>{t("landing.ctaTitle")}</h2>
                <p>{t("landing.ctaBody")}</p>
                <div className="lift-actions">
                  <Link href="/login?next=/tutor" className="lift-btn-primary">
                    {t("landing.ctaStart")}
                  </Link>
                  <Link href="/tongjie" className="lift-btn-quiet">
                    {t("landing.ctaCommunity")}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <LandingWordmark />
    </div>
    </>
  );
}
