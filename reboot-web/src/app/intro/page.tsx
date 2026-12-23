import type { Metadata } from "next";
import { HomeIntro } from "@/components/home/intro";

// 루틴이 있는 사람이 소개를 다시 볼 때 쓰는 주소. 검색에는 홈(/)만 나오게 한다.
export const metadata: Metadata = { title: "소개", robots: { index: false, follow: true }, alternates: { canonical: "/" } };

export default function IntroPage() {
  return <HomeIntro />;
}
