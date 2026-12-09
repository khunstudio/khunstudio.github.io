import type { Metadata } from "next";
import { InstallCard } from "@/components/pwa";
import { INSTALL_STEPS, type Platform } from "@/lib/install-steps";

export const metadata: Metadata = { title: "앱으로 설치", description: "RE:BOOT를 홈 화면에 추가해 앱처럼 쓰는 방법" };

const ORDER: Platform[] = ["ios-safari", "ios-chrome", "android", "android-samsung", "desktop", "ios-other"];

export default function AppPage() {
  return (
    <div className="wrap-narrow py-12 md:py-16">
      <p className="eyebrow">APP</p>
      <h1 className="h1 mt-3">RE:BOOT를 앱으로</h1>
      <p className="lead mt-3">스토어 없이 홈 화면에 바로 설치할 수 있어요. 지금 쓰는 기기에 맞는 방법을 먼저 보여 드려요.</p>
      <InstallCard full />
      <h2 className="sec-head h3 mt-14">다른 기기에서는</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {ORDER.map((k) => (
          <div key={k} className="card p-5">
            <p className="font-bold">{INSTALL_STEPS[k].title}</p>
            <ol className="small mt-2 grid gap-1">{INSTALL_STEPS[k].steps.map((t, i) => <li key={i}>{i + 1}. {t}</li>)}</ol>
          </div>
        ))}
      </div>
      <p className="small mt-8">설치해도 기록은 지금처럼 이 기기에 저장돼요. 다른 기기와 이어 쓰려면 MY에서 로그인 후 기록 백업을 켜 주세요.</p>
    </div>
  );
}
