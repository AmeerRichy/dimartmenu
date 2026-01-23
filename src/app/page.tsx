"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type Rect = { left: number; top: number; right: number; bottom: number };
type SlotKey = "L1" | "L2" | "L3" | "R1" | "R2" | "R3" | "B1";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function expandRect(r: Rect, pad: number): Rect {
  return { left: r.left - pad, top: r.top - pad, right: r.right + pad, bottom: r.bottom + pad };
}

/** ✅ Inline SVG loader so we can stroke-draw animate */
function InlineSvgDraw({
  src,
  size,
  className = "",
  strokeWidth = 2,
}: {
  src: string;
  size: number;
  className?: string;
  strokeWidth?: number;
}) {
  const [svg, setSvg] = useState<string>("");

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const res = await fetch(src, { cache: "force-cache" });
        const text = await res.text();

        const patched = text
          .replace(/<\?xml[\s\S]*?\?>/g, "")
          .replace(/<!DOCTYPE[\s\S]*?>/g, "")
          .replace(
            /<svg\b([^>]*)>/i,
            (m, attrs) => {
              const hasViewBox = /viewBox=/i.test(attrs);
              const withViewBox = hasViewBox ? attrs : `${attrs} viewBox="0 0 24 24"`;
              const cleaned = withViewBox
                .replace(/\swidth="[^"]*"/gi, "")
                .replace(/\sheight="[^"]*"/gi, "");
              return `<svg ${cleaned} width="100%" height="100%" fill="none" aria-hidden="true">`;
            }
          );

        if (!alive) return;
        setSvg(patched);
      } catch {
        if (!alive) return;
        setSvg("");
      }
    })();

    return () => {
      alive = false;
    };
  }, [src]);

  return (
    <div
      className={className}
      style={
        {
          width: size,
          height: size,
          ["--sw" as any]: strokeWidth,
        } as React.CSSProperties
      }
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

type SlotCfg = {
  key: SlotKey;
  src: string;
  size: number;
  strokeWidth: number;
};

export default function MenuWithCornerSvgs() {
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  const desktopWrapRef = useRef<HTMLDivElement | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);

  const [layoutReady, setLayoutReady] = useState(false);
  const [menuRect, setMenuRect] = useState<Rect | null>(null);

  // ✅ EXACT slots
  const SLOTS: SlotCfg[] = useMemo(
    () => [
      { key: "L1", src: "/svgs/chef-hat.svg", size: 120, strokeWidth: 2.2 },
      { key: "L2", src: "/svgs/hot-soup.svg", size: 120, strokeWidth: 2.2 },
      { key: "L3", src: "/svgs/canned-food.svg", size: 120, strokeWidth: 2.2 },

      { key: "R1", src: "/svgs/menu.svg", size: 120, strokeWidth: 2.2 },
      { key: "R2", src: "/svgs/toasting.svg", size: 120, strokeWidth: 2.2 },
      { key: "R3", src: "/svgs/dinner.svg", size: 120, strokeWidth: 2.2 },

      { key: "B1", src: "/svgs/menu (1).svg", size: 150, strokeWidth: 2.4 },
    ],
    []
  );

  useEffect(() => setMounted(true), []);

  // Desktop: no scroll | Mobile: scroll
  useEffect(() => {
    if (!mounted) return;

    const html = document.documentElement;
    const body = document.body;

    const apply = () => {
      const d = window.matchMedia("(min-width: 768px)").matches;
      setIsDesktop(d);

      if (d) {
        html.style.overflow = "hidden";
        body.style.overflow = "hidden";
        body.style.height = "100vh";
        body.style.touchAction = "none";
      } else {
        html.style.overflow = "";
        body.style.overflow = "";
        body.style.height = "";
        body.style.touchAction = "";
      }
    };

    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [mounted]);

  // measure menu rect
  useLayoutEffect(() => {
    if (!mounted) return;

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const el = isDesktop ? desktopWrapRef.current : mobileWrapRef.current;
      if (!el) return;

      const r = el.getBoundingClientRect();
      const rect: Rect = {
        left: clamp(r.left, 0, vw),
        top: clamp(r.top, 0, vh),
        right: clamp(r.right, 0, vw),
        bottom: clamp(r.bottom, 0, vh),
      };

      setMenuRect(rect);
      setLayoutReady(rect.right - rect.left > 50 && rect.bottom - rect.top > 50);
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mounted, isDesktop]);

  /**
   * ✅ ADJUST HERE (positions / gaps / rotations / float)
   */
  const TWEAK = useMemo(
    () => ({
      // gap between top/mid/bottom icons (bigger = more spacing)
      gapFactor: 0.38, // try 0.34 ~ 0.44

      // left/right strip center nudge (px)
      leftXOffset: 0,
      rightXOffset: 0,

      // bottom icon: move left and more bottom (px)
      bottomXOffset: -45, // ✅ slight left
      bottomYOffset: 28, // ✅ more bottom

      // rotations to match your screenshot vibe
      rot: {
        L1: -12,
        L2: 6,
        L3: -8,
        R1: 10,
        R2: -6,
        R3: 8,
        B1: -10,
      } as Record<SlotKey, number>,

      // float amplitude per icon (px)
      floatAmp: {
        L1: 10,
        L2: 12,
        L3: 9,
        R1: 10,
        R2: 12,
        R3: 9,
        B1: 14,
      } as Record<SlotKey, number>,

      // float duration per icon (seconds)
      floatDur: {
        L1: 6.8,
        L2: 7.6,
        L3: 6.4,
        R1: 6.9,
        R2: 7.8,
        R3: 6.5,
        B1: 8.2,
      } as Record<SlotKey, number>,

      // draw loop timings (seconds)
      trace: {
        draw: 1.9, // trace in
        hold: 2.4, // stay visible
        erase: 1.6, // trace out
        gap: 0.7, // pause before re-trace
      },
    }),
    []
  );

  // computed positions % (desktop only)
  const [pos, setPos] = useState<Record<SlotKey, { x: number; y: number }>>({
    L1: { x: 8, y: 20 },
    L2: { x: 8, y: 50 },
    L3: { x: 8, y: 80 },
    R1: { x: 92, y: 20 },
    R2: { x: 92, y: 50 },
    R3: { x: 92, y: 80 },
    B1: { x: 50, y: 92 },
  });

  // compute EXACT layout: 3 left, 3 right, 1 bottom (desktop only)
  useEffect(() => {
    if (!mounted || !layoutReady || !isDesktop || !menuRect) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const forbidden = expandRect(menuRect, 40);
    const leftStripW = Math.max(0, forbidden.left);
    const rightStripW = Math.max(0, vw - forbidden.right);
    const bottomStripH = Math.max(0, vh - forbidden.bottom);

    const menuH = menuRect.bottom - menuRect.top;

    const xLeft = (leftStripW > 60 ? leftStripW * 0.5 : vw * 0.08) + TWEAK.leftXOffset;
    const xRight =
      (rightStripW > 60 ? forbidden.right + rightStripW * 0.5 : vw * 0.92) + TWEAK.rightXOffset;

    // ✅ gap control
    const yTop = menuRect.top + menuH * 0.18;
    const yMid = menuRect.top + menuH * (0.18 + TWEAK.gapFactor);
    const yBot = menuRect.top + menuH * (0.18 + TWEAK.gapFactor * 2);

    const y1 = clamp(yTop, 60, vh - 60);
    const y2 = clamp(yMid, 60, vh - 60);
    const y3 = clamp(yBot, 60, vh - 60);

    // bottom
    const yBBase = bottomStripH > 80 ? forbidden.bottom + bottomStripH * 0.55 : vh * 0.99;
    const xBBase = vw * 0.3;

    const xB = xBBase + TWEAK.bottomXOffset;
    const yB = yBBase + TWEAK.bottomYOffset;

    const next: Record<SlotKey, { x: number; y: number }> = {
      L1: { x: (xLeft / vw) * 100, y: (y1 / vh) * 100 },
      L2: { x: (xLeft / vw) * 100, y: (y2 / vh) * 100 },
      L3: { x: (xLeft / vw) * 100, y: (y3 / vh) * 100 },

      R1: { x: (xRight / vw) * 100, y: (y1 / vh) * 100 },
      R2: { x: (xRight / vw) * 100, y: (y2 / vh) * 100 },
      R3: { x: (xRight / vw) * 100, y: (y3 / vh) * 100 },

      B1: { x: (xB / vw) * 100, y: (yB / vh) * 100 },
    };

    setPos(next);
  }, [mounted, layoutReady, isDesktop, menuRect, TWEAK]);

  // trace loop duration for CSS
  const loopDur =
    TWEAK.trace.draw + TWEAK.trace.hold + TWEAK.trace.erase + TWEAK.trace.gap;

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          /* Desktop-only icons */
          .slotIcon {
            position: absolute;
            left: var(--x);
            top: var(--y);
            transform: translate(-50%, -50%) rotate(var(--rot));
            pointer-events: none;
            color: rgba(255,255,255,0.92);
            filter: drop-shadow(0 10px 22px rgba(0,0,0,0.55));
            will-change: transform, opacity;
          }

          /* Nice float */
          .slotFloat {
            animation: slotFloat var(--floatDur) ease-in-out infinite alternate;
          }
          @keyframes slotFloat {
            0%   { transform: translate(-50%, -50%) rotate(var(--rot)) translateY(0px); }
            100% { transform: translate(-50%, -50%) rotate(var(--rot)) translateY(calc(var(--floatAmp) * -1)); }
          }

          /* ✅ SVG TRACE LOOP (draw -> hold -> erase -> gap -> repeat) */
          .svgDraw svg * { vector-effect: non-scaling-stroke; }

          .svgDraw svg path,
          .svgDraw svg line,
          .svgDraw svg polyline,
          .svgDraw svg polygon,
          .svgDraw svg circle,
          .svgDraw svg rect,
          .svgDraw svg ellipse {
            stroke: currentColor !important;
            fill: none !important;
            stroke-width: var(--sw, 2);
            stroke-linecap: round;
            stroke-linejoin: round;
            stroke-dasharray: 1400;
            stroke-dashoffset: 1400;
            opacity: 0;
            animation: traceLoop var(--loopDur) ease-in-out infinite;
            animation-delay: var(--traceDelay);
          }

          @keyframes traceLoop {
            /* start hidden */
            0%   { stroke-dashoffset: 1400; opacity: 0; }

            /* draw in */
            12%  { opacity: 1; }
            30%  { stroke-dashoffset: 0; opacity: 1; }

            /* hold */
            62%  { stroke-dashoffset: 0; opacity: 1; }

            /* erase out */
            86%  { stroke-dashoffset: 1400; opacity: 1; }

            /* small gap hidden */
            100% { stroke-dashoffset: 1400; opacity: 0; }
          }

          /* Phone pe bilkul hide */
          @media (max-width: 767px) {
            .slotIcon { display: none !important; }
          }

          @media (prefers-reduced-motion: reduce) {
            .slotFloat { animation: none !important; }
            .svgDraw svg path,
            .svgDraw svg line,
            .svgDraw svg polyline,
            .svgDraw svg polygon,
            .svgDraw svg circle,
            .svgDraw svg rect,
            .svgDraw svg ellipse {
              animation: none !important;
              stroke-dasharray: none !important;
              stroke-dashoffset: 0 !important;
              opacity: 1 !important;
            }
          }
        `,
        }}
      />

      <div className="bg-black overflow-x-hidden">
        <div className="relative md:fixed md:inset-0 md:grid md:place-items-center overflow-hidden bg-black">
          <div className="relative w-full md:w-auto md:h-auto md:grid md:place-items-center">
            {/* DESKTOP */}
            <div className="hidden md:block" ref={desktopWrapRef}>
              <Image
                src="/menud2.png"
                alt="Restaurant Menu Desktop"
                priority
                width={1333}
                height={749}
                className="max-w-[100vw] max-h-[100vh] w-auto h-auto object-contain"
              />
            </div>

            {/* MOBILE */}
            <div className="block md:hidden" ref={mobileWrapRef}>
              <Image
                src="/menup2.png"
                alt="Restaurant Menu Mobile"
                priority
                width={750}
                height={1333}
                className="w-full h-auto object-contain block"
              />
            </div>
          </div>

          {/* ✅ EXACT 3 LEFT + 3 RIGHT + 1 BOTTOM (DESKTOP ONLY) */}
          <div className="absolute inset-0 pointer-events-none">
            {mounted &&
              isDesktop &&
              SLOTS.map((s, i) => {
                const p = pos[s.key];
                const rot = TWEAK.rot[s.key];
                const floatAmp = TWEAK.floatAmp[s.key];
                const floatDur = TWEAK.floatDur[s.key];

                // stagger trace start so it looks alive
                const traceDelay = `${(i * 0.22).toFixed(2)}s`;

                return (
                  <div
                    key={s.key}
                    className="slotIcon slotFloat"
                    style={
                      {
                        ["--x" as any]: `${p.x}%`,
                        ["--y" as any]: `${p.y}%`,
                        ["--rot" as any]: `${rot}deg`,
                        ["--floatAmp" as any]: `${floatAmp}px`,
                        ["--floatDur" as any]: `${floatDur}s`,
                        ["--loopDur" as any]: `${loopDur}s`,
                        ["--traceDelay" as any]: traceDelay,
                      } as React.CSSProperties
                    }
                  >
                    <InlineSvgDraw
                      src={encodeURI(s.src)}
                      size={s.size}
                      strokeWidth={s.strokeWidth}
                      className="svgDraw"
                    />
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * ✅ WHERE TO ADJUST POSITIONS / GAPS?
 * 1) TWEAK.gapFactor      -> spacing between left/right icons (bigger = more gap)
 * 2) TWEAK.leftXOffset    -> move all LEFT icons left/right
 * 3) TWEAK.rightXOffset   -> move all RIGHT icons left/right
 * 4) TWEAK.bottomXOffset  -> bottom icon left/right  (currently slight left)
 * 5) TWEAK.bottomYOffset  -> bottom icon up/down     (currently more bottom)
 * 6) TWEAK.rot            -> per-icon rotations
 * 7) TWEAK.floatAmp/Dur   -> per-icon float feel
 * 8) TWEAK.trace          -> draw/hold/erase timings
 */
