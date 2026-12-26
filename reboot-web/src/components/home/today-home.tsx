"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "@/components/chrome";
import { Photo } from "@/components/photo";
import { fmtDay } from "@/components/timeline";
import { track } from "@/lib/analytics";
import { CONDITION_ORDER, CONDITIONS, evaluateConditions } from "@/lib/conditions";
import { crewOpen } from "@/lib/crew-config";
import { dayKey, dPlus, recommendedGuides, streak, visibleItems } from "@/lib/engine";
import { daysUntil, stepOf, toDate } from "@/lib/goals";
import { actions } from "@/lib/store";
import { fmtTotal, nextDate, pickDaily, slotFill, slotFor, timelineToday } from "@/lib/today";
import type { Slot, Store } from "@/lib/types";
import { ColonStage } from "./colon-stage";

export interface GuideLite { slug: string; title: string; read: number }

const SLOT: Record<Slot, string> = { am: "아침", pm: "저녁" };

/** 날짜나 시간대가 바뀌면 값이 달라진다. 앱을 켜 둔 채 다음 날이 되어도 새 하루로 넘어가게 한다 */
function useClock() {
  const now = () => `${dayKey()} ${slotFor()}`;
  const [clock, setClock] = useState(now);
  useEffect(() => {
    const tick = () => setClock(now());
    const id = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return clock;
}

export function TodayHome({ s, guides }: { s: Store; guides: GuideLite[] }) {
  const clock = useClock();
  const [picked, setPicked] = useState<{ clock: string; slot: Slot } | null>(null);
  const profile = s.profile!, routine = s.routine!;

  const today = s.records[dayKey()];
  const visible = visibleItems(routine.items, routine.situation);
  const tags = today?.conditions ?? [];
  const adj = evaluateConditions(tags, visible);
  const paused = new Set(adj.pausedItemIds);
  const planned = visible.filter((i) => !paused.has(i.id));
  const done = (today?.done ?? []).filter((id) => planned.some((i) => i.id === id));
  const full = planned.length > 0 && done.length === planned.length;
  const fill = slotFill(planned, done);
  const st = streak(s);
  const dp = dPlus(s);

  const auto = slotFor();
  const slot: Slot = picked?.clock === clock ? picked.slot : visible.some((i) => i.slot === auto) ? auto : auto === "am" ? "pm" : "am";
  const other: Slot = slot === "am" ? "pm" : "am";
  const leftIn = (x: Slot) => planned.filter((i) => i.slot === x && !done.includes(i.id));
  const left = leftIn(slot), otherLeft = leftIn(other).length;
  const list = visible.filter((i) => i.slot === slot);
  const go = (x: Slot) => setPicked({ clock, slot: x });

  const slugs = recommendedGuides(profile);
  const guide = guides.find((g) => g.slug === pickDaily(slugs));
  const tl = timelineToday(s);
  const next = nextDate(tl ? { ...s, goals: s.goals!.filter((g) => g.id !== tl.goal.id) } : s);
  // 일주일 안쪽이고, 실제로 쉬게 할 항목이 있을 때만 권한다
  const canSoften = !!tl && tl.left <= 7 && !tags.includes("important_soon")
    && evaluateConditions([...tags, "important_soon"], visible).pausedItemIds.length > paused.size;

  return (
    <div className="td">
      <section className="td-top band-ink">
        <h1 className="sr-only">오늘의 RE:BOOT</h1>
        <div className={`td-stage ${full ? "full" : ""}`}>
          <ColonStage am={fill.am} pm={fill.pm} className="absolute inset-0 h-full w-full" />
          <div className="wrap relative h-full">
            <div className="td-d" aria-hidden={full}>
              <p className={`display td-num ${dp > 99 ? "long" : ""}`}>D+{dp}</p>
              <p className="mt-4 text-[15px] text-[#d5d4cf]">{st > 0 && <><b className="text-white">{st}일</b> 연속 · </>}오늘 <b className="text-white tabular-nums">{done.length}/{planned.length}</b></p>
            </div>
          </div>
          <p className="td-fin" aria-hidden={!full}>오늘 루틴을 모두 했어요 · D+{dp}</p>
        </div>
      </section>

      <div className="wrap td-body">
        <div className="td-col">
          {tl && (
            <section className="td-tl band-ink" aria-label="다가오는 날 준비">
              <Link href="/goals/#timeline" className="flex items-center justify-between gap-4">
                <span className="min-w-0">
                  <span className="block text-[17px] font-bold leading-snug">{tl.goal.title}</span>
                  <span className="td-blocks" aria-hidden="true">{tl.goal.checkpoints!.map((c) => <i key={c.id} className={c.done ? "on" : ""} />)}</span>
                  <span className="sr-only">준비 {tl.goal.checkpoints!.filter((c) => c.done).length}/{tl.goal.checkpoints!.length}</span>
                </span>
                <span className="display flex-none whitespace-nowrap text-[34px]">{tl.left === 0 ? "오늘" : `D-${tl.left}`}</span>
              </Link>
              {tl.due.map((c) => {
                const step = stepOf(c.id), ago = -daysUntil(c.date);
                return step && (
                  <div key={c.id} className="td-due">
                    <button type="button" className={`td-item ${c.done ? "on" : ""}`} aria-pressed={c.done}
                      onClick={() => actions.toggleCheckpoint(tl.goal.id, c.id)}>
                      <span className="td-check"><Check /></span>
                      <span className="min-w-0">
                        <span className="td-title">{step.title}</span>
                        <span className="block text-[14px] leading-snug text-ink-mute">{step.why}</span>
                      </span>
                      {ago > 0 && <span className="whitespace-nowrap text-[13px] text-ink-mute">{ago}일 전 할 일</span>}
                    </button>
                    {step.guide && !c.done && <Link href={`/care/${step.guide.slug}/`} className="link td-due-link !text-white">{step.guide.label}</Link>}
                  </div>
                );
              })}
              {tl.next && !tl.due.some((c) => !c.done) && <p className="mt-3 text-[14.5px] leading-snug text-ink-mute">다음은 {fmtDay(tl.next.date)} · <span className="text-white">{stepOf(tl.next.id)?.title}</span></p>}
              {canSoften && <button type="button" className="btn btn-line mt-4 w-full !min-h-11 !text-[14.5px]" onClick={() => actions.toggleCondition("important_soon")}>오늘 루틴에서 자극 성분 쉬기</button>}
            </section>
          )}
          <section aria-label="지금 할 루틴">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[22px] font-bold leading-snug tracking-tight" aria-live="polite">
                {!list.length ? `${SLOT[slot]}에 할 루틴이 없어요` : left.length ? `${SLOT[slot]} ${left.length}개, ${fmtTotal(left.reduce((n, i) => n + i.minutes, 0))}` : `${SLOT[slot]} 루틴 끝`}
              </h2>
              <div className="flex flex-none gap-4" role="group" aria-label="시간대">
                {(["am", "pm"] as const).map((x) => (
                  <button key={x} type="button" className="td-tab" aria-pressed={slot === x} onClick={() => go(x)}>{SLOT[x]}</button>
                ))}
              </div>
            </div>
            <ul className="mt-1">
              {list.map((i) => {
                const off = paused.has(i.id), on = !off && done.includes(i.id);
                return (
                  <li key={i.id} className="border-t border-line first:border-t-0">
                    <button type="button" className={`td-item ${off ? "off" : on ? "on" : ""}`} aria-pressed={on} disabled={off}
                      onClick={() => { actions.toggleDone(i.id); track("routine_check", { mode: profile.mode }); }}>
                      <span className="td-check"><Check /></span>
                      <span className="min-w-0">
                        <span className="td-title">{i.title}</span>
                        {off && <span className="small block">오늘은 쉬어요</span>}
                      </span>
                      <span className="small whitespace-nowrap">{off ? "휴식" : fmtTotal(i.minutes)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!left.length && otherLeft > 0 && (
              <div className="band-ink mt-2 flex items-center justify-between gap-3 rounded-[16px] px-5 py-4">
                <p className="font-bold leading-snug">{list.length ? "잘했어요" : "지금은 쉬어도 돼요"}<span className="block text-[14px] font-normal text-ink-mute">{SLOT[other]}에 {otherLeft}개 남았어요</span></p>
                <button type="button" className="btn btn-primary !min-h-11 !px-5 whitespace-nowrap" onClick={() => go(other)}>{SLOT[other]} 보기</button>
              </div>
            )}
            <Link href="/routine/" className="link mt-3 inline-block py-2 text-[14px]">바르는 법 · 루틴 편집</Link>
          </section>

          <section aria-label="오늘 컨디션">
            <h2 className="td-h">오늘은 어떤 날이에요?</h2>
            <div className="td-chips" role="group" aria-label="오늘 컨디션">
              {CONDITION_ORDER.map((t) => (
                <button key={t} type="button" className="chip !h-11 flex-none" aria-pressed={tags.includes(t)} onClick={() => actions.toggleCondition(t)}>{CONDITIONS[t].label}</button>
              ))}
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3d3d3a]" aria-live="polite">{adj.tags.length ? adj.summary : "고르면 오늘 루틴이 맞춰져요."}</p>
            {adj.showDermNotice && <Link href="/care/breakout-dont/" className="link mt-2 inline-block text-[14px]">예민할 때 피할 행동</Link>}
          </section>
        </div>

        <div className="td-col">
          {guide && (
            <section aria-label="오늘 읽을 것">
              <h2 className="td-h">오늘 읽을 것</h2>
              <Link href={`/care/${guide.slug}/`} className="grid grid-cols-[118px_1fr] items-center gap-4">
                <Photo name={`care/${guide.slug}`} alt="" ratio="1 / 1" className="rounded-[14px]" />
                <span className="min-w-0">
                  <span className="block text-[17px] font-bold leading-snug tracking-tight">{guide.title}</span>
                  <span className="small mt-1 block">내 체크 결과로 골랐어요 · {guide.read}분</span>
                </span>
              </Link>
            </section>
          )}
          {next && (
            <Link href="/goals/" className="flex items-center justify-between gap-4 rounded-[16px] bg-sand px-5 py-4">
              <span className="min-w-0">
                <span className="block font-bold leading-snug">{next.title}</span>
                <span className="small">{toDate(next.date).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" })}</span>
              </span>
              <span className="display flex-none whitespace-nowrap text-[34px]">{next.left === 0 ? "오늘" : `D-${next.left}`}</span>
            </Link>
          )}
          {!tl && (
            <Link href="/goals/#timeline" className="flex items-center justify-between gap-4 rounded-[16px] border border-line px-5 py-4">
              <span className="min-w-0">
                <span className="block font-bold leading-snug">다가오는 날이 있어요?</span>
                <span className="small">날짜를 넣으면 준비할 일을 그날그날 알려줘요</span>
              </span>
              <span aria-hidden="true" className="text-[20px] font-bold">→</span>
            </Link>
          )}
          {crewOpen && <CrewLatest />}
        </div>
      </div>
    </div>
  );
}

interface CrewLine { id: string; title: string; meta: string }

/** CREW 최신 글 3개. 글이 없거나 연결이 안 되면 자리를 비워 둔다. Supabase 코드는 이때만 불러온다 */
function CrewLatest() {
  const [posts, setPosts] = useState<CrewLine[]>([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { sb, timeAgo, blockedIds } = await import("@/lib/crew");
      const { data: auth } = await sb().auth.getSession();
      const [{ data }, blocked] = await Promise.all([
        sb().from("posts").select("id, title, author, hidden, created_at, answer_count").order("created_at", { ascending: false }).limit(10),
        auth.session ? blockedIds() : Promise.resolve([] as string[]),
      ]);
      if (!alive || !data) return;
      setPosts(data.filter((p) => !p.hidden && !blocked.includes(p.author)).slice(0, 3)
        .map((p) => ({ id: p.id, title: p.title, meta: `${timeAgo(p.created_at)}${p.answer_count ? ` · 답변 ${p.answer_count}` : ""}` })));
    })().catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!posts.length) return null;
  return (
    <section aria-label="CREW 새 글">
      <div className="flex items-baseline justify-between">
        <h2 className="td-h">CREW 새 글</h2>
        <Link href="/crew/" className="small py-1 underline underline-offset-4">모두 보기</Link>
      </div>
      <ul>
        {posts.map((p) => (
          <li key={p.id} className="border-t border-line first:border-t-0">
            <Link href={`/crew/post/?id=${p.id}`} className="block py-3">
              <span className="line-clamp-2 text-[15.5px] font-medium leading-snug">{p.title}</span>
              <span className="small mt-0.5 block">{p.meta}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
