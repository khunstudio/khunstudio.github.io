"use client";

import Link from "next/link";
import { Check } from "@/components/chrome";
import { toDate, type GroomingStep } from "@/lib/goals";

export const dLabel = (n: number) => (n > 0 ? `D-${n}` : n === 0 ? "D-DAY" : `D+${-n}`);
export const fmtDay = (s: string) => toDate(s).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" });

export interface TimelineRow { id: string; step: GroomingStep; date?: string; done?: boolean; now?: boolean }

/** 날짜까지의 단계 목록. onToggle이 있으면 체크할 수 있고, 없으면 미리보기 */
export function TimelineList({ rows, onToggle }: { rows: TimelineRow[]; onToggle?: (id: string) => void }) {
  return (
    <ol className={onToggle ? "tl" : "tl tl-pre"}>
      {rows.map((r) => {
        const body = (
          <>
            {onToggle ? <span className="td-check"><Check /></span> : <span className="tl-dot" />}
            <span className="min-w-0">
              <span className="tl-when"><b>{dLabel(r.step.daysBefore)}</b>{r.date && ` · ${fmtDay(r.date)}`}</span>
              <span className="td-title">{r.step.title}</span>
              <span className="tl-why">{r.step.why}</span>
            </span>
          </>
        );
        return (
          <li key={r.id} className={r.now ? "now" : undefined}>
            {onToggle
              ? <button type="button" className={`tl-row ${r.done ? "td-item on" : ""}`} aria-pressed={!!r.done} onClick={() => onToggle(r.id)}>{body}</button>
              : <div className="tl-row">{body}</div>}
            {r.step.guide && <Link href={`/care/${r.step.guide.slug}/`} className="link tl-guide">{r.step.guide.label}</Link>}
          </li>
        );
      })}
    </ol>
  );
}
