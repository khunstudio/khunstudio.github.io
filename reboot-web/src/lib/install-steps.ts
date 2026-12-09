export type Platform = "ios-safari" | "ios-chrome" | "ios-other" | "android-samsung" | "android" | "desktop";

/** 기기 · 브라우저 구분. 아이패드는 스스로를 Mac이라고 알려서 터치 지원으로 한 번 더 본다 */
export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const ipad = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/i.test(ua) || ipad) {
    if (/CriOS/i.test(ua)) return "ios-chrome";
    if (/FxiOS|EdgiOS|KAKAOTALK|NAVER|Instagram|FBAN|FBAV/i.test(ua)) return "ios-other";
    return "ios-safari";
  }
  if (/android/i.test(ua)) return /SamsungBrowser/i.test(ua) ? "android-samsung" : "android";
  return "desktop";
}

export const INSTALL_STEPS: Record<Platform, { title: string; steps: string[] }> = {
  "ios-safari": { title: "아이폰 · 아이패드 Safari", steps: ["아래(아이패드는 위) 공유 버튼 □↑ 을 눌러요", "목록을 내려 ‘홈 화면에 추가’를 눌러요", "오른쪽 위 ‘추가’를 누르면 끝이에요"] },
  "ios-chrome": { title: "아이폰 · 아이패드 Chrome", steps: ["주소창 오른쪽 공유 버튼 □↑ 을 눌러요", "‘홈 화면에 추가’를 눌러요 (안 보이면 목록을 끝까지 내려 보세요)", "‘추가’를 누르면 끝이에요. 메뉴에 없으면 Safari에서 열어 같은 방법으로 해 주세요"] },
  "ios-other": { title: "카카오톡 · 인스타그램 안", steps: ["지금 앱 안의 브라우저(카카오톡 · 인스타그램 등)에서는 설치가 안 돼요", "오른쪽 아래 메뉴에서 ‘Safari로 열기’를 눌러요", "Safari에서 공유 □↑ → ‘홈 화면에 추가’"] },
  "android-samsung": { title: "삼성 인터넷", steps: ["아래 메뉴 ≡ 를 눌러요", "‘현재 페이지 추가’ → ‘홈 화면’을 눌러요"] },
  android: { title: "안드로이드 Chrome", steps: ["오른쪽 위 메뉴 ⋮ 를 눌러요", "‘앱 설치’ 또는 ‘홈 화면에 추가’를 눌러요"] },
  desktop: { title: "PC Chrome · Edge", steps: ["주소창 오른쪽 끝의 설치 아이콘 ⊕ 를 눌러요", "안 보이면 메뉴 ⋮ → ‘저장 및 공유’ 또는 ‘앱’ → ‘RE:BOOT 설치’"] },
};

