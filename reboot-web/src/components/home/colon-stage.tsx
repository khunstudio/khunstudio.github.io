"use client";

import { useEffect, useRef } from "react";

// 매일의 콜론: 위 큐브 = 아침, 아래 큐브 = 저녁. 체크한 만큼 주황색이 차오르고,
// 둘 다 차면 음영이 빠지며 로고의 콜론이 되고 RE:BOOT가 완성된다 (홈 히어로의 마지막 장면과 같다).

type P = [number, number];
const WHITE = ["#f2f2f0", "#a9a8a4", "#ffffff"]; // 앞 · 옆 · 위
const ORANGE = ["#ff5a1f", "#c63e0c", "#ff7d4d"];
const FONT = '"Chakra Petch", sans-serif';

function face(g: CanvasRenderingContext2D, color: string, pts: P[]) {
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = 0.8;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
  g.stroke();
}

/** 두 색 사이 */
function blend(a: string, b: string, t: number) {
  const ch = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t)).join(",")})`;
}

/** 앞면 왼쪽 위가 (x, y), 한 변 s, 사선 깊이 d, 채움 r(0~1), 평면 정도 f(0=입체, 1=로고 실루엣) */
function cube(g: CanvasRenderingContext2D, x: number, y: number, s: number, d: number, r: number, f: number) {
  const block = (h: number, c: string[], top: boolean) => {
    const t = y + s - h;
    if (d > 0.3) {
      face(g, blend(c[1], c[0], f), [[x + s, t], [x + s + d, t - d], [x + s + d, y + s - d], [x + s, y + s]]);
      if (top) face(g, blend(c[2], c[0], f), [[x, t], [x + d, t - d], [x + s + d, t - d], [x + s, t]]);
    }
    face(g, c[0], [[x, t], [x + s, t], [x + s, y + s], [x, y + s]]);
  };
  block(s, WHITE, true);
  if (r > 0.005) block(s * r, ORANGE, r > 0.99);
}

export function ColonStage({ am, pm, centered = false, className = "" }: { am: number; pm: number; centered?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef({ am, pm });
  const kick = useRef(() => {});

  useEffect(() => { target.current = { am, pm }; kick.current(); }, [am, pm]);

  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext("2d");
    if (!g) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const cur = { am: 0, pm: centered ? 1 : 0, f: 0 };
    let raf = 0, last = 0;

    const draw = (now: number) => {
      raf = 0;
      const W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H) return;
      const D = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(W * D), h = Math.round(H * D);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }

      // 화면 주사율과 상관없이 같은 속도로
      const dt = last ? Math.min(50, now - last) : 16;
      let moving = false;
      const to = (k: "am" | "pm" | "f", v: number, speed: number) => {
        const gap = v - cur[k];
        if (reduced.matches || Math.abs(gap) < 0.003) cur[k] = v;
        else { cur[k] += gap * (1 - Math.exp(-dt / speed)); moving = true; }
      };
      const t = target.current;
      to("am", t.am, 120);
      to("pm", t.pm, 120);
      to("f", !centered && t.am === 1 && t.pm === 1 && cur.am > 0.97 && cur.pm > 0.97 ? 1 : 0, 160);

      g.setTransform(D, 0, 0, D, 0, 0);
      g.clearRect(0, 0, W, H);
      const f = cur.f, wide = W >= 700;
      const mix = (a: number, b: number) => a + (b - a) * f;
      const inner = Math.min(W, 1160); // .wrap과 같은 폭
      const right = (W + inner) / 2 - (wide ? 40 : 20);

      const fs = wide ? 112 : Math.min(84, W * 0.2);
      g.font = `700 ${fs}px ${FONT}`;
      const re = g.measureText("RE").width, boot = g.measureText("BOOT").width;
      // 로고 비율: 글자 높이 = 조각 6 + 간격 1 + 조각 6, 옆 여백은 글자 높이의 4분의 1쯤 (글꼴 자체 여백을 뺀 값)
      const cap = fs * 0.7, m1 = cap * 6 / 13, s1 = m1 / 2, padL = fs * 0.146, padR = fs * 0.09;
      const x1 = (W - (re + boot + m1 + padL + padR)) / 2 + re + padL;
      const base = H * 0.5 + cap / 2 - 8;

      const s0 = centered ? Math.min(110, H * 0.27) : wide ? 90 : Math.min(76, W * 0.195);
      const d0 = s0 * 0.34, gap = d0 + 14;
      const x0 = centered ? (W - s0 - d0) / 2 : right - s0 - d0;
      const y0 = (H - (s0 * 2 + gap + d0)) / 2 + d0 - (centered ? 0 : 4);
      const s = mix(s0, s1), d = mix(d0, s1), x = mix(x0, x1);
      const yA = mix(y0, base - cap + s1), yP = mix(y0 + s0 + gap, base - s1);
      cube(g, x, yP, s, d, cur.pm, f);
      cube(g, x, yA, s, d, cur.am, f);

      if (!centered && f < 0.5) {
        g.globalAlpha = 1 - f * 2;
        g.fillStyle = "#d5d4cf";
        g.font = '500 14px "IBM Plex Sans KR", sans-serif';
        g.textAlign = "right";
        g.fillText("아침", x - 12, yA + s);
        g.fillText("저녁", x - 12, yP + s);
        g.textAlign = "left";
        g.globalAlpha = 1;
      }
      if (f > 0.3) {
        g.globalAlpha = (f - 0.3) / 0.7;
        g.fillStyle = "#fff";
        g.font = `700 ${fs}px ${FONT}`;
        const off = (1 - f) * 40;
        g.fillText("RE", x1 - padL - re - off, base);
        g.fillText("BOOT", x1 + m1 + padR + off, base);
        g.globalAlpha = 1;
      }
      last = moving ? now : 0;
      if (moving) run();
    };
    const run = () => { raf = raf || requestAnimationFrame(draw); };
    kick.current = run;
    const ro = new ResizeObserver(run);
    ro.observe(cv);
    document.fonts?.load(`700 40px ${FONT}`, "REBOT").then(run, () => {});
    document.fonts?.load('500 14px "IBM Plex Sans KR"', "아침저녁").then(run, () => {});
    return () => { cancelAnimationFrame(raf); ro.disconnect(); kick.current = () => {}; };
  }, [centered]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
