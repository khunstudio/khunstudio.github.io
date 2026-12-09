"use client";

import { useEffect, useState } from "react";

/** 서비스 워커 등록 (배포 환경에서만) */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => { /* 실패해도 사이트는 그대로 */ });
  }, []);
  return null;
}

import { INSTALL_STEPS, detectPlatform, type Platform } from "@/lib/install-steps";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** 홈 화면에 추가 안내: 설치 버튼을 줄 수 있는 브라우저는 버튼, 나머지는 기기별 순서 */
export function InstallCard({ full = false }: { full?: boolean }) {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setPlatform(detectPlatform());
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    const done = () => setInstalled(true);
    addEventListener("beforeinstallprompt", on);
    addEventListener("appinstalled", done);
    return () => { removeEventListener("beforeinstallprompt", on); removeEventListener("appinstalled", done); };
  }, []);

  if (!platform) return null;
  if (installed) return full ? <p className="notice mt-6"><span>이미 앱으로 열려 있어요. 홈 화면의 RE:BOOT 아이콘으로 들어오면 돼요.</span></p> : null;
  const guide = INSTALL_STEPS[platform];
  return (
    <section className={full ? "mt-6" : "mt-14"}>
      <div className="rounded-[16px] bg-ink p-6 text-white">
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid gap-[5px]" aria-hidden="true"><i className="block h-4 w-4 bg-signal" /><i className="block h-4 w-4 bg-signal" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">RE:BOOT를 앱처럼 쓰기</p>
            <p className="mt-1 text-[14px] text-ink-mute">홈 화면에 아이콘이 생기고, 주소창 없이 전체 화면으로 열려요. 한 번 본 화면은 인터넷이 끊겨도 열려요.</p>
          </div>
          {evt && (
            <button type="button" className="btn btn-primary" onClick={async () => { await evt.prompt(); const r = await evt.userChoice; if (r.outcome === "accepted") setInstalled(true); setEvt(null); }}>
              홈 화면에 추가
            </button>
          )}
        </div>
        {!evt && (
          <div className="mt-5 border-t border-ink-line pt-4">
            <p className="text-[13px] font-semibold text-ink-mute">{guide.title}에서 설치하는 법</p>
            <ol className="mt-2 grid gap-1.5 text-[14.5px]">
              {guide.steps.map((t, i) => <li key={i} className="flex gap-2"><span className="font-display text-signal">{i + 1}</span><span>{t}</span></li>)}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
