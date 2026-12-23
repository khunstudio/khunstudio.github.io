"use client";

import Link from "next/link";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { useStore } from "@/lib/store";
import { ColonStage } from "./colon-stage";
import { TodayHome, type GuideLite } from "./today-home";

const noop = () => () => {};
const isApp = () => matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** 홈 고르기: 루틴 있음 → 오늘 화면 / 앱으로 열었는데 루틴 없음 → 시작 화면 / 그 외 → 소개(children) */
export function HomeSwitch({ guides, children }: { guides: GuideLite[]; children: React.ReactNode }) {
  const s = useStore();
  const app = useSyncExternalStore(noop, isApp, () => false);
  const view = !s ? null : s.routine && s.profile ? "today" : app ? "first" : "intro";

  // 첫 표시는 layout의 HOME_GATE가 정하고, 그다음부터는 여기서 맞춘다
  useLayoutEffect(() => {
    const h = document.documentElement;
    if (!view) return;
    if (view === "intro") h.removeAttribute("data-home");
    else h.setAttribute("data-home", view);
    return () => h.removeAttribute("data-home");
  }, [view]);

  if (view === "today") return <TodayHome s={s!} guides={guides} />;
  if (view === "first") return <FirstRun />;
  return (
    <>
      {!view && <div className="home-wait band-ink" aria-hidden="true" />}
      <div className="home-intro">{children}</div>
    </>
  );
}

function FirstRun() {
  return (
    <section className="td-first band-ink">
      <ColonStage am={0} pm={1} centered className="td-first-stage" />
      <div className="mx-auto grid w-full max-w-[420px] px-6 pb-8">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">오늘 할 관리부터<br />정해 볼까요?</h1>
        <p className="mt-3 text-ink-mute">30초면 아침 · 저녁 루틴이 만들어져요.</p>
        <Link href="/start/" className="btn btn-primary mt-7">30초 체크 시작</Link>
        <Link href="/login/?next=%2F" className="btn mt-1 text-white">쓰던 기록이 있어요 · 로그인</Link>
        <Link href="/intro/" className="py-2 text-center text-[14px] text-ink-mute underline underline-offset-4">RE:BOOT가 뭔가요?</Link>
      </div>
    </section>
  );
}
