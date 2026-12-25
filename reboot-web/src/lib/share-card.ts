"use client";

// 공유 카드: 브라우저 안에서 canvas로만 그린다 (서버 업로드 없음).
// 피부 고민 · 생활 모드(복무 여부) · 소속 · 날짜 같은 정보는 넣지 않는다.

export type CardFormat = "story" | "feed";
export interface CardData {
  nickname?: string;
  goal: string;
  /** 시작한 날부터 센 D+ */
  dPlus: number;
  /** 지금 단계 (부팅 · 적응 · 습관 · 리부트 완료) */
  stage: string;
  /** 다음 단계까지 남은 날 문구 */
  left: string;
  streak: number;
  week: number[]; // 최근 7일 완료율 0~1
}

export const CARD_SIZE: Record<CardFormat, [number, number]> = { story: [1080, 1920], feed: [1080, 1350] };

function displayFont(): string {
  const probe = document.createElement("span");
  probe.className = "display";
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const f = getComputedStyle(probe).fontFamily;
  probe.remove();
  return f;
}

export async function drawCard(canvas: HTMLCanvasElement, fmt: CardFormat, d: CardData) {
  const [W, H] = CARD_SIZE[fmt];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  // Archivo의 좁은 폭(condensed)을 쓰도록. 지원하지 않는 브라우저는 기본 폭으로 그린다.
  const stretch = (v: "condensed" | "normal") => { if ("fontStretch" in ctx) (ctx as unknown as { fontStretch: string }).fontStretch = v; };
  const disp = displayFont();
  const sans = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';
  try {
    await Promise.all([
      document.fonts.load(`800 120px ${disp}`),
      document.fonts.load(`700 60px ${sans}`, "실천기록"),
    ]);
  } catch { /* 폰트 로딩 실패 시 기본 글꼴 */ }

  const ORANGE = "#FF5A1F";
  const P = 96;
  ctx.fillStyle = "#111111";
  ctx.fillRect(0, 0, W, H);

  // 워드마크: 콜론은 글꼴이 아니라 로고의 육각형 두 조각 (조각 6 : 간격 1 : 조각 6 = 글자 높이)
  const wm = (x: number, y: number, size: number, tail = "BOOT") => {
    stretch("condensed"); ctx.font = `800 ${size}px ${disp}`;
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("RE", x, y);
    const cap = ctx.measureText("E").actualBoundingBoxAscent;
    const m = cap * 6 / 13;
    const cx = x + ctx.measureText("RE").width + size * 0.146;
    const piece = (top: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      [[.5, 0], [1, 0], [1, .5], [.5, 1], [0, 1], [0, .5]].forEach(([u, v], i) => (i ? ctx.lineTo(cx + u * m, top + v * m) : ctx.moveTo(cx + u * m, top + v * m)));
      ctx.fill();
    };
    piece(y - cap, ORANGE);
    piece(y - m, "#fff");
    ctx.fillStyle = "#fff";
    ctx.fillText(tail, cx + m + size * 0.09, y);
  };
  wm(P, P + 64, 72);

  const story = fmt === "story";
  let y = story ? 640 : 420;

  ctx.fillStyle = "#9B9A95";
  stretch("condensed"); ctx.font = `700 34px ${disp}`;
  ctx.fillText(d.nickname ? `${d.nickname.toUpperCase()} · MY RECORD` : "MY RECORD", P, y - (story ? 230 : 170));

  // D+ 숫자: "D" 흰색, "+" 주황, 숫자 흰색
  const big = story ? 300 : 250;
  stretch("condensed"); ctx.font = `800 ${big}px ${disp}`;
  const by = y + (story ? 110 : 80);
  let bx = P - 8;
  ctx.fillStyle = "#fff"; ctx.fillText("D", bx, by); bx += ctx.measureText("D").width;
  ctx.fillStyle = ORANGE; ctx.fillText("+", bx, by); bx += ctx.measureText("+").width;
  ctx.fillStyle = "#fff"; ctx.fillText(String(d.dPlus), bx, by);
  stretch("normal"); ctx.font = `700 52px ${sans}`;
  ctx.fillText(`${d.stage} · ${d.left}`, P, y + (story ? 210 : 170));

  // 목표
  y += story ? 360 : 290;
  ctx.fillStyle = ORANGE;
  ctx.fillRect(P, y - 44, 10, 56);
  ctx.fillStyle = "#fff";
  stretch("normal"); ctx.font = `600 46px ${sans}`;
  ctx.fillText(d.goal, P + 34, y);
  ctx.fillStyle = "#9B9A95";
  ctx.font = `500 36px ${sans}`;
  ctx.fillText(d.streak > 0 ? `${d.streak}일 연속으로 이어가는 중` : "오늘부터 다시 시작", P + 34, y + 62);

  // 최근 7일
  y += story ? 220 : 160;
  const gap = 18;
  const cell = (W - P * 2 - gap * 6) / 7;
  d.week.forEach((r, i) => {
    const x = P + i * (cell + gap);
    ctx.fillStyle = r >= 0.99 ? ORANGE : r > 0 ? "#7a3a22" : "#2E2E2C";
    ctx.beginPath();
    ctx.roundRect(x, y, cell, cell, 14);
    ctx.fill();
  });
  ctx.fillStyle = "#9B9A95";
  stretch("condensed"); ctx.font = `600 28px ${disp}`;
  ctx.fillText("LAST 7 DAYS", P, y + cell + 54);

  // 하단
  wm(P, H - P - 10, 64, "BOOT YOURSELF.");
  ctx.fillStyle = ORANGE;
  ctx.fillRect(P, H - P - 110, 120, 8);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png"));
}
