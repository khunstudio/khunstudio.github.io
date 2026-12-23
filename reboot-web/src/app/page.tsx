import { GUIDES } from "@/content/guides";
import { HomeIntro } from "@/components/home/intro";
import { HomeSwitch } from "@/components/home/home-switch";

// 처음 온 사람에게는 소개, 루틴이 있는 사람에게는 오늘 화면. 검색엔진이 읽는 HTML은 늘 소개다.
export default function Home() {
  const guides = GUIDES.map((g) => ({ slug: g.slug, title: g.title, read: g.read }));
  return (
    <HomeSwitch guides={guides}>
      <HomeIntro />
    </HomeSwitch>
  );
}
