// 인스타 이미지 만들기: reboot-web 폴더에서 `node marketing/instagram/build.cjs`
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "../.."), out = __dirname, file = (p) => "file://" + path.join(root, p);
const cm = '<i class="cm"></i>', wm = `<span class="wm">RE${cm}BOOT</span>`;
const foot = `<footer>${wm}<span>re-boot.kr</span></footer>`;

// 콘셉트 4장: 사진 위 / 글 아래. 눈과 빛 위에는 글자를 올리지 않는다
const concept = [
  { id: "1-on", img: "kv-beam", pos: "62% 50%", h: "타고난 건 그대로 두고,<br>오늘의 나를 다시 켜요.", s: "뭘 할지 알려주고, 했는지 같이 기록해요." },
  { id: "2-flow", img: "kv-glow", pos: "50% 0", fade: 1, h: "챙기는 남자가<br>기본값이 되도록.", s: "성별이 아니라 태도의 문제예요." },
  { id: "3-stack", img: "kv-rim", pos: "56% 0", fade: 1, h: "남은 날 말고,<br>쌓인 날을 세요.", s: "시작한 날이 D+1이에요." },
  { id: "4-rise", img: "kv-fly", pos: "79% 40%", cls: "sig", h: "자기관리는,<br>내 인생을 입체로.", s: "목적이 아니라, 나를 더 입체적으로 만드는 수단이에요." },
];
const steps = [
  ["D-14", "머리 예약하고<br>하고 싶은 것 정하기", ["원하는 머리 사진 두 장 저장 (정면 · 옆)", "피부과 상담 계획이 있다면 질문 메모"]],
  ["D-7", "새 제품 멈추고<br>보습만 챙기기", ["처음 쓰는 제품은 휴가 뒤에 시작", "자외선 차단은 빼먹지 않기"]],
  ["D-3", "머리 다듬고<br>입을 옷 정하기", ["막 자른 머리는 며칠 지나면 더 자연스러워요", "사복은 미리 한 번 입어보기"]],
  ["D-1", "손톱 정리하고<br>일찍 자기", ["거스러미는 뜯지 말고 깎기", "면도는 내일 아침에 여유 있게"]],
  ["D-DAY", "면도하고 선크림<br>바르고 나가기", ["거울로 뒷모습 · 옷깃 확인", "준비는 끝났어요. 재밌게 놀다 와요"]],
];
const blocks = (n) => `<div class="bl">${steps.map((_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>`;
const phone = `<div class="ph"><img src="${file("marketing/instagram/src/today.webp")}"></div>`;

const pages = [
  ...["feed", "story"].flatMap((k) => concept.map((c) => [`${k}-${c.id}`, k, `con ${c.cls || ""} ${c.fade ? "fade" : ""} ${c.img}`,
    `<div class="pic"><img src="${file(`public/images/${c.img}.webp`)}" style="object-position:${c.pos}"></div><div class="tx"><h1>${c.h}</h1><p>${c.s}</p>${foot}</div>`])),
  ["leave-1-cover", "feed", "sig cover", `<p class="k">저장해 두고 하나씩</p><h1>휴가 전,<br>뭐부터 하지?</h1><b class="num">D-14</b>${blocks(0)}${foot}`],
  ...steps.map(([d, t, l], i) => [`leave-${i + 2}-${d.toLowerCase()}`, "feed", `step ${i % 2 ? "" : "pap"}`,
    `<b class="num ${d.length > 4 ? "long" : ""}">${d}</b><h1>${t}</h1><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul>${blocks(i + 1)}${foot}`]),
  ["leave-7-app", "feed", "app", `<div class="cp"><h1>날짜만 넣으면<br>그날 할 일이 떠요.</h1><p>re-boot.kr · 로그인 없이 바로</p></div>${phone}`],
  ["story-5-timeline", "story", "app", `<div class="cp"><h1>날짜만 넣으면<br>그날 할 일이 떠요.</h1><p>휴가 · 전역 · 입대 · 면접</p></div>${phone}`],
  ["profile", "sq", "prof", cm],
];
const f = (p) => `url("${file("node_modules/@fontsource/" + p)}")`;
const css = `
@font-face{font-family:CP;font-weight:700;src:${f("chakra-petch/files/chakra-petch-latin-700-normal.woff2")}}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"IBM Plex Sans KR";word-break:keep-all;-webkit-font-smoothing:antialiased;letter-spacing:-.03em}
.c{position:relative;overflow:hidden;width:1080px;height:1350px;background:#111;color:#fff;--sg:#ff5a1f;--mu:#a7a6a1}
.story{height:1920px}.sq{height:1080px}
.sig{background:#ff5a1f;color:#111;--sg:#fff;--mu:#111}.pap{background:#f4f3f0;color:#111;--mu:#5d5c57}
h1{font-weight:700;font-size:86px;line-height:1.24;letter-spacing:-.045em}
.cm{display:inline-block;width:.3231em;height:.7em;margin:0 .09em 0 .146em;background:linear-gradient(var(--sg) 50%,currentColor 50%);clip-path:polygon(50% 0,100% 0,100% 23.077%,50% 46.154%,50% 53.846%,100% 53.846%,100% 76.923%,50% 100%,0 100%,0 76.923%,50% 53.846%,50% 46.154%,0 46.154%,0 23.077%)}
.wm{font:700 46px/1 CP;letter-spacing:-.01em}
footer{position:absolute;left:76px;right:76px;bottom:60px;display:flex;justify-content:space-between;align-items:baseline}
footer>span:last-child{font:700 30px/1 CP;letter-spacing:.01em}
.pic{position:absolute;inset:0 0 auto;height:880px}.pic img{width:100%;height:100%;object-fit:cover;display:block}
.fade .pic{height:915px}.fade .pic img{mask-image:linear-gradient(#000 66%,transparent)}
.kv-rim .pic{height:800px;top:56px}.kv-rim .pic img{mask-image:linear-gradient(transparent,#000 9%,#000 66%,transparent),linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask-composite:intersect}
.con .tx{position:absolute;inset:918px 0 0;padding:0 76px}
.con h1{font-size:78px}.con .tx p{margin-top:16px;font-size:35px;color:var(--mu);font-weight:500}
.story .pic{height:1230px}.story.kv-rim .pic{height:900px;top:300px}
.story .tx{top:1285px}.story h1{font-size:88px}.story footer{bottom:auto;top:395px}
.num{display:block;font:700 330px/.8 CP;letter-spacing:-.04em}
.cover .k{position:absolute;left:76px;top:84px;font-size:38px;font-weight:700}
.cover h1{position:absolute;left:76px;top:150px;font-size:124px;line-height:1.16}
.cover .num{position:absolute;left:62px;bottom:290px;font-size:452px}
.step{padding:104px 76px}.step .num{color:#ff5a1f;margin-left:-14px}.step .long{font-size:290px;line-height:.91}
.step h1{margin-top:84px;font-size:104px;line-height:1.2}
.step ul{list-style:none;margin-top:44px}.step li{position:relative;padding-left:40px;font-size:41px;line-height:1.6;font-weight:500;color:var(--mu)}
.step li::before{content:"";position:absolute;left:0;top:.62em;width:16px;height:16px;background:#ff5a1f}
.bl{position:absolute;left:76px;bottom:176px;display:flex;gap:16px}.bl i{width:44px;height:44px;border:4px solid currentColor}.bl .on{background:#ff5a1f;border-color:#ff5a1f}
.app{background:#ff5a1f;color:#111}.app .cp{padding:88px 76px 0}.app h1{font-size:98px;line-height:1.2}.app p{margin-top:20px;font-size:40px;font-weight:700}
.ph{position:absolute;left:50%;top:440px;width:590px;translate:-50% 0;border:14px solid #111;border-radius:84px;overflow:hidden;background:#111}.ph img{display:block;width:100%}
.story.app .cp{padding-top:270px}.story .ph{top:700px;width:760px}
.prof{display:grid;place-items:center;font-size:740px}.prof .cm{margin:0}`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const kr = ["500", "700"].map((w) => `<link rel="stylesheet" href="${file(`node_modules/@fontsource/ibm-plex-sans-kr/${w}.css`)}">`).join("");
  const tmp = path.join(out, ".tmp.html");
  fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8">${kr}<style>${css}</style>${pages.map(([n, k, c, h]) => `<div id="${n}" class="c ${k} ${c}">${h}</div>`).join("")}`);
  await p.goto("file://" + tmp); await p.evaluate(() => document.fonts.ready);
  console.log(await p.evaluate(() => [...document.querySelectorAll("h1,p,li,.num")].filter((e) => { const c = e.closest(".c").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right > c.right - 40; }).map((e) => "넘침: " + e.textContent).join("\n") || "글자 넘침 없음"));
  for (const [n] of pages) await p.locator("#" + n).screenshot({ path: path.join(out, n + ".jpg"), type: "jpeg", quality: 93 });
  fs.unlinkSync(tmp); await b.close();
})();
