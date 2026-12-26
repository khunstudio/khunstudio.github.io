import { dayKey } from "./engine.ts";
import { ANCHOR_LABEL, daysUntil, isTimeline, stepOf } from "./goals.ts";
import type { Checkpoint, LifeGoal, RoutineItem, Slot, Store } from "./types.ts";

// 오늘 화면(루틴이 있는 사람의 홈) 규칙

/** <body> 맨 앞에서 실행: 저장된 루틴과 설치 여부로 첫 화면을 정한다. store.ts의 KEY · 판정과 같아야 한다 */
export const HOME_GATE = `(function(){try{var h=document.documentElement,s=JSON.parse(localStorage.getItem("reboot:v1")||"null"),m=!!(s&&s.version===1&&s.routine&&s.profile);if(m)h.setAttribute("data-member","");if(location.pathname==="/"){if(m)h.setAttribute("data-home","today");else if(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)h.setAttribute("data-home","first")}}catch(e){}})()`;

/** 새벽 4시 ~ 오후 3시 전은 아침, 나머지는 저녁 */
export const slotFor = (d: Date = new Date()): Slot => (d.getHours() >= 4 && d.getHours() < 15 ? "am" : "pm");

/** 아침 · 저녁 큐브가 차오른 정도(0~1). 한쪽 시간대에 항목이 없으면 전체 비율을 같이 쓴다 */
export function slotFill(planned: RoutineItem[], done: string[]): Record<Slot, number> {
  const r = (list: RoutineItem[]) => (list.length ? list.filter((i) => done.includes(i.id)).length / list.length : null);
  const all = r(planned) ?? 0;
  return { am: r(planned.filter((i) => i.slot === "am")) ?? all, pm: r(planned.filter((i) => i.slot === "pm")) ?? all };
}

/** 0.5분 단위 합계 → "1분 30초" */
export function fmtTotal(min: number): string {
  const sec = Math.round(min * 60), m = Math.floor(sec / 60), s = sec % 60;
  return [m ? `${m}분` : "", s ? `${s}초` : ""].filter(Boolean).join(" ") || "0초";
}

/** 기준일 · 목표 · 체크포인트 중 오늘 이후 가장 가까운 것 하나 */
export function nextDate(s: Store, today = new Date()): { title: string; date: string; left: number } | null {
  const key = dayKey(today);
  const list = [
    ...(s.anchor ? [{ title: s.anchor.label || ANCHOR_LABEL[s.anchor.kind], date: s.anchor.date }] : []),
    ...(s.goals ?? []).filter((g) => !g.done).flatMap((g) => [
      ...(g.date ? [{ title: g.title, date: g.date }] : []),
      ...(g.checkpoints ?? []).filter((c) => !c.done).map((c) => ({ title: c.title, date: c.date })),
    ]),
  ].filter((x) => x.date >= key).sort((a, b) => a.date.localeCompare(b.date));
  return list[0] ? { ...list[0], left: daysUntil(list[0].date, today) } : null;
}

export interface TimelineToday { goal: LifeGoal; left: number; due: Checkpoint[]; next?: Checkpoint }

/** 가장 가까운 준비 일정. due는 오늘 할 일(체크해도 오늘은 남는다)과,
 *  못 한 지난 일 중 아직 의미 있는 것(다음 단계 전이거나 늦게라도 할 일). 당일에는 당일 할 일만 */
export function timelineToday(s: Store, today = new Date()): TimelineToday | null {
  const key = dayKey(today);
  const goal = (s.goals ?? []).filter((g) => !g.done && g.date && g.date >= key && isTimeline(g)).sort((a, b) => a.date!.localeCompare(b.date!))[0];
  if (!goal) return null;
  const cps = goal.checkpoints!, left = daysUntil(goal.date!, today);
  const latest = cps.filter((c) => c.date <= key).at(-1)?.id;
  return {
    goal, left,
    due: cps.filter((c) => c.date === key || (left > 0 && c.date < key && !c.done && (c.id === latest || stepOf(c.id)?.catchUp))),
    next: cps.find((c) => c.date > key && !c.done),
  };
}

/** 날짜마다 하나씩 돌아가며 고른다 */
export function pickDaily<T>(list: T[], today = new Date()): T | undefined {
  const n = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
  return list.length ? list[n % list.length] : undefined;
}
