/**
 * RE:BOOT 로고의 콜론. 정사각 틀을 45도로 깎은 육각형 두 조각이고 조각 6 : 간격 1 : 조각 6 = 글자 높이.
 * 위 = 시그널 오렌지(다음), 아래 = 글자색(지금). 모양은 globals.css의 .cm.
 * solo: 글자 옆이 아니라 콜론만 단독으로 쓸 때 (좌우 여백 없음)
 */
export function ColonMark({ solo = false, className = "" }: { solo?: boolean; className?: string }) {
  return <span className={`cm ${solo ? "cm-solo" : ""} ${className}`} aria-hidden="true" />;
}
