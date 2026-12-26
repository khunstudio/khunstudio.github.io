"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "@/components/chrome";
import { dLabel, fmtDay, TimelineList } from "@/components/timeline";
import { dPlus } from "@/lib/engine";
import {
  ANCHOR_LABEL, bucketFor, personalizePhase, anchorKindFor, daysUntil, googleCalendarUrl, GROOMING_TEMPLATE_ORDER, GROOMING_TEMPLATES, isTimeline, newGoal, newTimelineGoal, phaseFor, planTimeline, stepOf, templateFor, toICS, ymd,
  type GroomingTemplateId,
} from "@/lib/goals";
import { MODES } from "@/lib/labels";
import { actions, useStore } from "@/lib/store";
import type { Anchor } from "@/lib/types";

const fmtDate = (s: string) => { const [y, m, d] = s.split("-"); return `${y}.${m}.${d}`; };
const ANCHOR_TEMPLATE: Record<Anchor["kind"], GroomingTemplateId> = { enlist: "enlist", discharge: "discharge", target: "day" };

function downloadICS(name: string, events: { title: string; date: string }[]) {
  const blob = new Blob([toICS(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${name}.ics`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GoalsView() {
  const s = useStore();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [anchorDate, setAnchorDate] = useState("");
  const [tlPicked, setTlPicked] = useState<GroomingTemplateId | null>(null);
  const [tlName, setTlName] = useState("");
  const [tlDate, setTlDate] = useState("");
  const [tlMsg, setTlMsg] = useState<string | null>(null);

  // 내용은 저장소를 읽은 뒤에 그려지므로 #timeline 위치는 직접 찾아간다
  const ready = !!s;
  useEffect(() => { if (ready && location.hash === "#timeline") document.getElementById("timeline")?.scrollIntoView(); }, [ready]);

  if (!s) return <div className="wrap-narrow py-14 small">불러오는 중…</div>;

  const mode = s.profile?.mode ?? "everyday";
  const kind: Anchor["kind"] = s.anchor?.kind ?? anchorKindFor(mode);
  const anchor = s.anchor && s.anchor.kind === kind ? s.anchor : undefined;
  const left = anchor ? daysUntil(anchor.date) : null;
  const me = { age: s.profile?.age, status: s.profile?.status, focus: s.profile?.focus };
  const phase = left !== null ? personalizePhase(phaseFor(kind, left), me) : null;
  const goals = s.goals ?? [];
  const open = goals.filter((g) => !g.done);
  const done = goals.filter((g) => g.done);
  const suggestions = bucketFor(mode, me).filter((t) => !goals.some((g) => g.title === t));
  const today = ymd(new Date());
  const timelines = open.filter(isTimeline).sort((a, b) => a.date!.localeCompare(b.date!));
  const others = open.filter((g) => !isTimeline(g));
  const tlKind = tlPicked ?? templateFor(s.profile?.mode);
  const plan = tlDate ? planTimeline(tlKind, tlDate) : [];

  const allEvents = [
    ...(anchor ? [{ title: `RE:BOOT · ${ANCHOR_LABEL[kind]}`, date: anchor.date }] : []),
    ...open.flatMap((g) => [
      ...(g.date ? [{ title: `목표 · ${g.title}`, date: g.date }] : []),
      ...(g.checkpoints ?? []).filter((c) => !c.done && c.date >= today).map((c) => ({ title: c.title, date: c.date })),
    ]),
  ];

  return (
    <div className="wrap-narrow py-10 md:py-14">
      <p className="eyebrow">GOALS · {MODES[mode].ko}</p>
      <h1 className="h1 mt-3">하루 루틴 말고,<br />이번 시즌에 해낼 것.</h1>
      <p className="lead mt-3">{ANCHOR_LABEL[kind]}을 정하면 남은 기간에 맞춰 지금 할 것을 추천해요. 버킷리스트와 시험 같은 목표도 넣을 수 있어요.</p>

      {/* 기준 날짜 */}
      <section className="band-ink mt-8 rounded-[20px] p-6">
        {anchor && left !== null ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{ANCHOR_LABEL[kind]} · {fmtDate(anchor.date)}</p>
                <p className="display mt-2 text-[64px] leading-none" style={{ textTransform: "none" }}>{dLabel(left)}</p>
              </div>
              {s.profile && <p className="text-right text-[14px] text-ink-mute">지금까지 쌓은 날<br /><b className="display text-[28px] text-white" style={{ textTransform: "none" }}>D<span className="colon">+</span>{dPlus(s)}</b></p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn btn-line !min-h-10 !text-[14px]" href={googleCalendarUrl(`RE:BOOT · ${ANCHOR_LABEL[kind]}`, anchor.date)} target="_blank" rel="noopener">구글 캘린더에 추가 ↗</a>
              <button type="button" className="btn btn-ghost !min-h-10 !text-[14px] !text-ink-mute" onClick={() => actions.setAnchor(undefined)}>날짜 바꾸기</button>
            </div>
          </>
        ) : (
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (anchorDate) actions.setAnchor({ kind, date: anchorDate }); }}>
            <p className="eyebrow">{ANCHOR_LABEL[kind]} 정하기</p>
            <p className="text-[15px] text-ink-mute">{kind === "enlist" ? "입영 날짜가 정해졌다면 넣어 주세요. 미정이면 예상 날짜도 괜찮아요." : kind === "discharge" ? "전역 예정일을 넣어 주세요." : "이번 시즌의 목표일 (예: 올해 마지막 날)을 정해요."}</p>
            <div className="flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="anchor-date">{ANCHOR_LABEL[kind]}</label>
              <input id="anchor-date" type="date" className="field max-w-[220px] !text-ink" value={anchorDate} min={today} onChange={(e) => setAnchorDate(e.target.value)} />
              {kind === "target" && <button type="button" className="chip !border-white/30 !bg-transparent !text-white" onClick={() => setAnchorDate(`${new Date().getFullYear()}-12-31`)}>올해 마지막 날</button>}
              <button type="submit" className="btn btn-primary !min-h-11" disabled={!anchorDate}>저장</button>
            </div>
          </form>
        )}
      </section>

      {/* 그날까지 준비 순서 */}
      <section id="timeline" className="mt-12 scroll-mt-20" aria-label="그날까지 준비">
        <h2 className="sec-head h3">그날까지, 하루에 하나씩</h2>
        <p className="small mt-1">날짜를 넣으면 준비할 일을 나눠서, 그날이 되면 오늘 화면에 띄워 드려요.</p>

        {timelines.map((g) => {
          const gl = daysUntil(g.date!);
          const rows = g.checkpoints!.flatMap((c) => { const step = stepOf(c.id); return step ? [{ id: c.id, step, date: c.date, done: c.done, now: c.date === today }] : []; });
          return (
            <article key={g.id} className="card mt-5 p-5">
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-[19px] font-bold leading-snug">{g.title}</h3>
                  <p className="small mt-0.5">준비 {rows.filter((r) => r.done).length}/{rows.length}</p>
                </div>
                <p className="display flex-none text-[38px] leading-none">{dLabel(gl)}</p>
              </div>
              {gl < 0 && <p className="mt-3 text-[15px]">그날이 지났어요. 마무리하면 &lsquo;해낸 것&rsquo;에 남아요.</p>}
              <TimelineList rows={rows} onToggle={(id) => actions.toggleCheckpoint(g.id, id)} />
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                {gl <= 0
                  ? <button type="button" className="btn btn-dark !min-h-11" onClick={() => actions.toggleGoal(g.id)}>마무리하기</button>
                  : <button type="button" className="btn btn-line !min-h-11" onClick={() => downloadICS("reboot-timeline", [{ title: g.title, date: g.date! }, ...rows.filter((r) => !r.done && r.date >= today).map((r) => ({ title: `${r.step.title} (${g.title} 준비)`, date: r.date }))])}>내 캘린더에 넣기</button>}
                <button type="button" className="btn btn-ghost !min-h-11 !text-mute" onClick={() => actions.removeGoal(g.id)}>삭제</button>
              </div>
            </article>
          );
        })}

        <form
          className="mt-5 rounded-[16px] border border-line p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!plan.length) return;
            const g = newTimelineGoal(tlKind, tlDate, tlName);
            if (open.some((x) => x.title === g.title)) { setTlMsg(`${g.title}, 이미 넣은 날이에요.`); return; }
            actions.addGoal(g);
            setTlMsg(`${g.title} 준비를 시작했어요. 오늘 화면에서도 볼 수 있어요.`);
            setTlDate(""); setTlName("");
          }}
        >
          <p className="font-bold">{timelines.length ? "다른 날 추가하기" : "어떤 날이에요?"}</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="어떤 날">
            {GROOMING_TEMPLATE_ORDER.map((id) => (
              <button key={id} type="button" className="chip !h-11" aria-pressed={tlKind === id} onClick={() => { setTlPicked(id); setTlMsg(null); }}>{GROOMING_TEMPLATES[id].shortLabel}</button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {tlKind === "day" && <input className="field max-w-[220px]" aria-label="이름 (선택)" placeholder="이름 (예: 면접)" maxLength={20} value={tlName} onChange={(e) => setTlName(e.target.value)} />}
            <input type="date" aria-label="날짜" className="field max-w-[180px]" value={tlDate} min={today} onChange={(e) => { setTlDate(e.target.value); setTlMsg(null); }} />
            {anchor && anchor.date >= today && anchor.date !== tlDate && ANCHOR_TEMPLATE[kind] === tlKind && (
              <button type="button" className="chip !h-11" onClick={() => setTlDate(anchor.date)}>{ANCHOR_LABEL[kind]} {fmtDay(anchor.date)}</button>
            )}
          </div>
          {(plan.length > 0 || !timelines.length) && <TimelineList rows={plan.length ? plan.map((x) => ({ id: String(x.step.daysBefore), step: x.step, date: x.date })) : GROOMING_TEMPLATES[tlKind].steps.map((step) => ({ id: String(step.daysBefore), step }))} />}
          {plan.length > 0 && plan.length < GROOMING_TEMPLATES[tlKind].steps.length && <p className="small mt-3">남은 날에 맞춰 지금 할 수 있는 것만 골랐어요.</p>}
          <button type="submit" className="btn btn-primary mt-5 w-full sm:w-auto" disabled={!plan.length}>이 순서로 준비하기</button>
        </form>
        <p className="mt-3 text-[15px] font-semibold" role="status">{tlMsg}</p>
        <p className="small mt-1">RE:BOOT 편집 제안이에요. 시술이나 특정 관리를 권하지 않아요.</p>
      </section>

      {/* 지금 단계 */}
      {phase && (
        <section className="mt-10">
          <h2 className="sec-head h3">지금은 &lsquo;{phase.title}&rsquo; 구간</h2>
          <p className="small mt-1">{phase.focus}</p>
          {phase.todo.length > 0 && (
            <ul className="mt-4 grid gap-2">
              {phase.todo.map((t) => {
                const added = goals.some((g) => g.title === t);
                return (
                  <li key={t} className="card flex items-center justify-between gap-3 px-4 py-3">
                    <span className="text-[15px]">{t}</span>
                    <button type="button" className="btn btn-ghost !min-h-9 !text-signal-ink" disabled={added} onClick={() => actions.addGoal(newGoal(t, "suggest"))}>{added ? "추가됨" : "+ 목표로"}</button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="small mt-2">남은 기간에 따라 구간이 바뀌면 추천도 바뀌어요. 규칙 기반 추천이에요.</p>
        </section>
      )}

      {/* 내 목표 */}
      <section className="mt-12">
        <h2 className="sec-head h3">내 버킷리스트 · 목표 <span className="small font-normal">{done.length}/{goals.length}</span></h2>
        <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { actions.addGoal(newGoal(title, "custom", date || undefined)); setTitle(""); setDate(""); } }}>
          <label className="sr-only" htmlFor="goal-title">목표</label>
          <input id="goal-title" className="field" placeholder="예: 토익 시험, 머리 탈색해 보기, 운전면허" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
          <label className="sr-only" htmlFor="goal-date">날짜 (선택)</label>
          <input id="goal-date" type="date" className="field sm:w-[170px]" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
          <button type="submit" className="btn btn-dark !min-h-11" disabled={!title.trim()}>추가</button>
        </form>
        <p className="small mt-2">날짜를 넣으면 D-300 · 200 · 100 · 30 · 7 점검 일정을 자동으로 만들어요. (지난 시점은 빼요)</p>

        {others.length > 0 && (
          <ul className="mt-6 grid gap-3">
            {others.map((g) => {
              const gl = g.date ? daysUntil(g.date) : null;
              return (
                <li key={g.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <button type="button" className="rcheck !mt-0.5" aria-pressed={false} aria-label={`${g.title} 완료`} onClick={() => actions.toggleGoal(g.id)}><Check /></button>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{g.title}</p>
                      {g.date && <p className="small mt-0.5">{fmtDate(g.date)} · {dLabel(gl!)}</p>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {g.date && <a className="text-[12.5px] font-semibold underline underline-offset-2" href={googleCalendarUrl(`목표 · ${g.title}`, g.date)} target="_blank" rel="noopener">캘린더 ↗</a>}
                      <button type="button" className="text-[12.5px] text-mute underline underline-offset-2" onClick={() => actions.removeGoal(g.id)}>삭제</button>
                    </div>
                  </div>
                  {g.checkpoints && g.checkpoints.length > 0 && (
                    <ul className="mt-3 grid gap-1.5 border-t border-line pt-3">
                      {g.checkpoints.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-3 text-[14px]">
                          <label className="flex items-center gap-2">
                            <input type="checkbox" checked={c.done} onChange={() => actions.toggleCheckpoint(g.id, c.id)} />
                            <span className={c.done ? "text-mute line-through" : ""}>{c.title.replace(`${g.title} · `, "")}</span>
                          </label>
                          <a className="small shrink-0 underline underline-offset-2" href={googleCalendarUrl(c.title, c.date)} target="_blank" rel="noopener">{fmtDate(c.date)} ↗</a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {allEvents.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-line !min-h-11" onClick={() => downloadICS("reboot-goals", allEvents)}>일정 {allEvents.length}개 한 번에 캘린더로 (.ics)</button>
            <span className="small">구글 · 애플 · 아웃룩 캘린더에서 열 수 있어요.</span>
          </div>
        )}

        {done.length > 0 && (
          <details className="mt-6">
            <summary className="cursor-pointer font-semibold">해낸 것 {done.length}개</summary>
            <ul className="mt-3 grid gap-2">
              {done.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-3 text-[15px]">
                  <span>✓ {g.title}</span>
                  <button type="button" className="small underline" onClick={() => actions.toggleGoal(g.id)}>되돌리기</button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* 추천 버킷리스트 */}
      {suggestions.length > 0 && (
        <section className="mt-12">
          <h2 className="sec-head h3">{MODES[mode].ko} 시기에 해보면 좋은 것</h2>
          <p className="small mt-1">RE:BOOT 편집 제안이에요. 눌러서 내 목록에 넣고, 날짜는 나중에 정해도 돼요.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {suggestions.map((t) => (
              <button key={t} type="button" className="chip" onClick={() => actions.addGoal(newGoal(t, "suggest"))}>+ {t}</button>
            ))}
          </div>
          {mode === "prepare" && <Link href="/care/before-buzz/" className="link mt-4 inline-block text-[14.5px]">머리 밀기 전에 해볼 것 읽기 →</Link>}
        </section>
      )}

      {!s.profile && (
        <p className="small mt-10">생활 단계(입대 준비 · 복무 중 · 전역 후 · 일반)에 맞춘 추천을 받으려면 <Link href="/start/" className="link">30초 체크</Link>를 먼저 해 주세요.</p>
      )}
      <p className="small mt-10">목표와 일정은 이 브라우저에만 저장돼요. 캘린더 버튼은 로그인 없이 구글 캘린더 '일정 추가' 화면을 열어요.</p>
    </div>
  );
}
