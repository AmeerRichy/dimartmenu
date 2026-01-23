"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";

type Corner = "tl" | "tr" | "bl" | "br";

type IconCfg = {
  src: string;
  size: number;
  x: number;
  y: number;
  rot: number;
  driftX: number;
  driftY: number;
  dur: number;
  delay: number;
  opacity: number;
  fadeDur: number;
  fadeDelay: number;
  rot2: number;
};

type Rect = { left: number; top: number; right: number; bottom: number };

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function shuffle<T>(arr: T[]) {
  return [...arr].sort(() => Math.random() - 0.5);
}
function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function expandRect(r: Rect, pad: number): Rect {
  return {
    left: r.left - pad,
    top: r.top - pad,
    right: r.right + pad,
    bottom: r.bottom + pad,
  };
}
function rectHasArea(r: Rect) {
  return r.right > r.left && r.bottom > r.top;
}
function pointInsideRect(x: number, y: number, r: Rect) {
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function pickOutsidePoint(opts: {
  corner: Corner;
  vw: number;
  vh: number;
  forbidden: Rect;
}) {
  const { corner, vw, vh, forbidden } = opts;

  const zones: Record<Corner, Rect> = {
    tl: { left: 0, top: 0, right: forbidden.left, bottom: forbidden.top },
    tr: { left: forbidden.right, top: 0, right: vw, bottom: forbidden.top },
    bl: { left: 0, top: forbidden.bottom, right: forbidden.left, bottom: vh },
    br: { left: forbidden.right, top: forbidden.bottom, right: vw, bottom: vh },
  };

  const z = zones[corner];

  const strips: Rect[] = [
    { left: 0, top: 0, right: forbidden.left, bottom: vh },
    { left: forbidden.right, top: 0, right: vw, bottom: vh },
    { left: 0, top: 0, right: vw, bottom: forbidden.top },
    { left: 0, top: forbidden.bottom, right: vw, bottom: vh },
  ].filter(rectHasArea);

  const tryRects: Rect[] = [];
  if (rectHasArea(z)) tryRects.push(z);

  if (corner === "tl") {
    if (strips[0]) tryRects.push(strips[0]);
    if (strips[2]) tryRects.push(strips[2]);
  } else if (corner === "tr") {
    if (strips[1]) tryRects.push(strips[1]);
    if (strips[2]) tryRects.push(strips[2]);
  } else if (corner === "bl") {
    if (strips[0]) tryRects.push(strips[0]);
    if (strips[3]) tryRects.push(strips[3]);
  } else {
    if (strips[1]) tryRects.push(strips[1]);
    if (strips[3]) tryRects.push(strips[3]);
  }

  for (const s of strips) if (!tryRects.includes(s)) tryRects.push(s);

  if (tryRects.length === 0) {
    return {
      x: corner.includes("r") ? vw * 0.92 : vw * 0.08,
      y: corner.includes("b") ? vh * 0.9 : vh * 0.1,
    };
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    const r = tryRects[Math.floor(rand(0, tryRects.length))];
    const x = rand(r.left, r.right);
    const y = rand(r.top, r.bottom);
    if (!pointInsideRect(x, y, forbidden)) return { x, y };
  }

  return {
    x: corner.includes("r") ? vw * 0.94 : vw * 0.06,
    y: corner.includes("b") ? vh * 0.92 : vh * 0.08,
  };
}

export default function MenuWithCornerSvgs() {
  const [mounted, setMounted] = useState(false);

  const ICON_SVGS = useMemo(
    () => [
      "/svgs/canape.svg",
      "/svgs/canned-food.svg",
      "/svgs/chef-hat.svg",
      "/svgs/chicken-bucket.svg",
      "/svgs/cloche.svg",
      "/svgs/dinner.svg",
      "/svgs/food.svg",
      "/svgs/garlic.svg",
      "/svgs/grocery-bag.svg",
      "/svgs/hot-soup.svg",
      "/svgs/ingredient.svg",
      "/svgs/kebab.svg",
      "/svgs/menu (1).svg",
      "/svgs/menu.svg",
      "/svgs/restaurant.svg",
      "/svgs/salad.svg",
      "/svgs/spring-rolls.svg",
      "/svgs/taco.svg",
      "/svgs/toasting.svg",
    ],
    []
  );

  const desktopWrapRef = useRef<HTMLDivElement | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);

  const [icons, setIcons] = useState<IconCfg[]>([]);
  const [layoutReady, setLayoutReady] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

      setLayoutReady(rect.right - rect.left > 50 && rect.bottom - rect.top > 50);
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mounted, isDesktop]);

  useEffect(() => {
    if (!mounted || !layoutReady) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const el = isDesktop ? desktopWrapRef.current : mobileWrapRef.current;
    if (!el) return;

    const r = el.getBoundingClientRect();
    const menuRect: Rect = {
      left: clamp(r.left, 0, vw),
      top: clamp(r.top, 0, vh),
      right: clamp(r.right, 0, vw),
      bottom: clamp(r.bottom, 0, vh),
    };

    const forbidden = expandRect(menuRect, isDesktop ? 40 : 24);

    const corners: Corner[] = ["tl", "tr", "bl", "br"];
    const picked = shuffle(ICON_SVGS).slice(0, 12);

    const placedIcons: { x: number; y: number; size: number }[] = [];

    const checkOverlap = (
      x: number,
      y: number,
      size: number,
      minDist: number
    ) => {
      for (const placed of placedIcons) {
        const dx = x - placed.x;
        const dy = y - placed.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const reqDist = (size + placed.size) / 2 + minDist;
        if (dist < reqDist) return true;
      }
      return false;
    };

    const generated: IconCfg[] = picked.map((src, i) => {
      const corner = corners[Math.floor(i / 3)] as Corner;
      const idxInCorner = i % 3;

      const size =
        idxInCorner === 0
          ? rand(70, 90)
          : idxInCorner === 1
          ? rand(55, 75)
          : rand(45, 65);

      let pt = pickOutsidePoint({ corner, vw, vh, forbidden });
      let attempts = 0;
      const minSpacing = isDesktop ? 30 : 20;

      while (checkOverlap(pt.x, pt.y, size, minSpacing) && attempts < 100) {
        pt = pickOutsidePoint({ corner, vw, vh, forbidden });
        attempts++;
      }

      placedIcons.push({ x: pt.x, y: pt.y, size });

      return {
        src,
        size: Math.round(size),
        x: (pt.x / vw) * 100,
        y: (pt.y / vh) * 100,
        rot: rand(-12, 12),
        rot2: rand(-8, 8),
        driftX: rand(-20, 20),
        driftY: rand(-18, 18),
        dur: rand(9, 15),
        delay: rand(-8, 0),
        opacity: rand(0.5, 0.75),
        fadeDur: rand(8, 13),
        fadeDelay: rand(-6, 0),
      };
    });

    setIcons(generated);
  }, [mounted, ICON_SVGS, layoutReady, isDesktop]);

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          .iconFloat {
            animation: floaty var(--dur) ease-in-out var(--delay) infinite alternate,
              fadeLoop var(--fadeDur) ease-in-out var(--fadeDelay) infinite;
          }

          @keyframes floaty {
            0% {
              transform: translate(-50%, -50%) rotate(0deg);
            }
            50% {
              transform: translate(
                  calc(-50% + (var(--dx) * 0.55)),
                  calc(-50% + (var(--dy) * 0.55))
                )
                rotate(calc(var(--rot2) * 0.6));
            }
            100% {
              transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy)))
                rotate(var(--rot2));
            }
          }

          @keyframes fadeLoop {
            0% { opacity: 0; }
            12% { opacity: 1; }
            75% { opacity: 1; }
            100% { opacity: 0; }
          }

          /* ✅ PHONE pe SVGs bilkul hide */
          @media (max-width: 767px) {
            .iconFloat { display: none !important; }
          }

          @media (prefers-reduced-motion: reduce) {
            .iconFloat {
              animation: none !important;
            }
          }
        `,
        }}
      />

      <div className="bg-black overflow-x-hidden">
        <div className="relative md:fixed md:inset-0 md:grid md:place-items-center overflow-hidden bg-black">
          <div className="relative w-full md:w-auto md:h-auto md:grid md:place-items-center">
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

          <div className="absolute inset-0 pointer-events-none">
            {mounted &&
              isDesktop &&  /* ✅ ONLY render icons on desktop */
              icons.map((ic, idx) => (
                <div
                  key={idx}
                  className="iconFloat absolute will-change-transform"
                  style={
                    {
                      left: `${ic.x}%`,
                      top: `${ic.y}%`,
                      width: ic.size,
                      height: ic.size,
                      opacity: ic.opacity,
                      transform: `translate(-50%, -50%) rotate(${ic.rot}deg)`,
                      ["--dx" as any]: `${ic.driftX}px`,
                      ["--dy" as any]: `${ic.driftY}px`,
                      ["--dur" as any]: `${ic.dur}s`,
                      ["--delay" as any]: `${ic.delay}s`,
                      ["--rot2" as any]: `${ic.rot2}deg`,
                      ["--fadeDur" as any]: `${ic.fadeDur}s`,
                      ["--fadeDelay" as any]: `${ic.fadeDelay}s`,
                    } as React.CSSProperties
                  }
                >
                  <img
                    src={encodeURI(ic.src)}
                    alt=""
                    draggable={false}
                    className="w-full h-full object-contain invert opacity-90"
                  />
                </div>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
