import assert from "node:assert/strict";
import test from "node:test";
import { GUIDES } from "../src/content/guides.ts";
import { GROOMING_TEMPLATES, isTimeline, newGoal, newTimelineGoal, planTimeline, stepOf, timelineTitle, type GroomingTemplateId } from "../src/lib/goals.ts";
import { timelineToday } from "../src/lib/today.ts";
import type { Store } from "../src/lib/types.ts";

const on = (s: string) => new Date(`${s}T12:00:00`);
const dates = (id: GroomingTemplateId, date: string, today: string) => planTimeline(id, date, on(today)).map((p) => p.date);
const store = (...goals: Store["goals"] & object) => ({ version: 1, records: {}, modeHistory: [], goals }) as Store;

test("휴가 타임라인은 D-14 · 7 · 3 · 1 · 당일을 역산한다", () => {
  assert.deepEqual(dates("leave", "2026-11-20", "2026-11-01"), ["2026-11-06", "2026-11-13", "2026-11-17", "2026-11-19", "2026-11-20"]);
});

test("해가 바뀌어도 날짜가 맞는다", () => {
  assert.deepEqual(dates("leave", "2027-01-02", "2026-12-26"), ["2026-12-26", "2026-12-30", "2027-01-01", "2027-01-02"]);
});

test("지난 단계는 빼고, 딱 그날인 단계는 넣는다", () => {
  assert.deepEqual(dates("leave", "2026-11-20", "2026-11-15"), ["2026-11-17", "2026-11-19", "2026-11-20"]);
  assert.equal(dates("leave", "2026-11-20", "2026-11-13")[0], "2026-11-13");
});

test("늦게 넣어도 머리 다듬기처럼 할 수 있는 일은 오늘로 온다", () => {
  assert.deepEqual(dates("leave", "2026-11-20", "2026-11-18"), ["2026-11-18", "2026-11-19", "2026-11-20"]);
  assert.deepEqual(dates("leave", "2026-11-20", "2026-11-20"), ["2026-11-20"]);
  assert.deepEqual(dates("leave", "2026-11-20", "2026-11-21"), []);
});

test("이름에 날짜가 들어가 같은 종류도 구분된다", () => {
  assert.equal(timelineTitle("leave", "2027-01-09"), "1월 9일 휴가");
  assert.equal(timelineTitle("day", "2027-01-09", " 면접 "), "1월 9일 면접");
});

test("예전에 저장된 체크포인트 id도 내용을 찾는다", () => {
  for (const id of ["gt-leave-14", "gt-leave-7", "gt-leave-3", "gt-leave-1", "gt-discharge-30", "gt-discharge-14", "gt-discharge-7", "gt-discharge-3", "gt-discharge-1"]) assert.ok(stepOf(id), id);
  assert.equal(stepOf("cp-7"), undefined);
  assert.equal(isTimeline(newGoal("토익", "custom", "2027-06-01")), false);
});

test("오늘 화면: 가까운 일정의 오늘 할 일, 못 한 지난 일, 다음 일", () => {
  const near = newTimelineGoal("leave", "2026-11-20", "", on("2026-11-01"));
  const far = newTimelineGoal("discharge", "2027-02-01", "", on("2026-11-01"));
  const s = store(far, near);
  const at = (d: string) => timelineToday(s, on(d))!;
  assert.equal(at("2026-11-05").goal.title, "11월 20일 휴가");
  assert.deepEqual([at("2026-11-05").due.length, at("2026-11-05").next?.id], [0, "gt-leave-14"]);
  const due = (d: string) => at(d).due.map((c) => c.id);
  assert.deepEqual(due("2026-11-10"), ["gt-leave-14"], "다음 단계 전까지는 남는다");
  assert.deepEqual(due("2026-11-13"), ["gt-leave-7"], "다음 단계가 오면 넘어간다");
  assert.deepEqual(due("2026-11-19"), ["gt-leave-3", "gt-leave-1"], "늦게라도 할 일은 전날까지 남는다");
  near.checkpoints![1].done = true;
  assert.deepEqual([due("2026-11-13"), due("2026-11-14")], [["gt-leave-7"], []], "한 일은 그날만 보인다");
  assert.deepEqual([at("2026-11-20").left, due("2026-11-20")], [0, ["gt-leave-0"]]);
  assert.equal(at("2026-11-21").goal.title, "2월 1일 전역");
  assert.equal(timelineToday(store()), null);
});

test("단계 글 링크는 실제 있는 글이고, 시술 권유나 의료 처방 표현이 없다", () => {
  const steps = Object.values(GROOMING_TEMPLATES).flatMap((t) => t.steps);
  for (const s of steps) if (s.guide) assert.ok(GUIDES.some((g) => g.slug === s.guide!.slug), s.guide.slug);
  assert.ok(!/시술\s*받|압출|보톡스|필러|처방|치료하/.test(steps.map((s) => s.title + s.why).join(" ")));
});
