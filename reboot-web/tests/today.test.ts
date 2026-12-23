import assert from "node:assert/strict";
import test from "node:test";
import { fmtTotal, nextDate, pickDaily, slotFill, slotFor } from "../src/lib/today.ts";
import type { RoutineItem, Store } from "../src/lib/types.ts";

const item = (id: string, slot: "am" | "pm") => ({ id, slot }) as RoutineItem;

test("시간대: 새벽 4시부터 오후 3시 전까지 아침", () => {
  const at = (h: number) => slotFor(new Date(2026, 11, 23, h));
  assert.deepEqual([3, 4, 14, 15, 23].map(at), ["pm", "am", "am", "pm", "pm"]);
});

test("큐브는 시간대별로 차고, 한쪽이 비면 전체 비율을 쓴다", () => {
  assert.deepEqual(slotFill([item("a", "am"), item("b", "am"), item("c", "pm")], ["a", "x"]), { am: 0.5, pm: 0 });
  assert.deepEqual(slotFill([item("a", "pm"), item("b", "pm")], ["a"]), { am: 0.5, pm: 0.5 });
  assert.deepEqual(slotFill([], []), { am: 0, pm: 0 });
});

test("시간 합계 표기", () => {
  assert.deepEqual([0.5, 1.5, 2, 15.2].map(fmtTotal), ["30초", "1분 30초", "2분", "15분 12초"]);
});

test("다가오는 날짜는 끝나지 않은 것 중 가장 가까운 것, 오늘 포함", () => {
  const s = {
    version: 1, records: {}, modeHistory: [],
    anchor: { kind: "discharge", date: "2027-06-01" },
    goals: [
      { id: "1", title: "지난 것", date: "2026-12-01", done: false, source: "custom", createdAt: "" },
      { id: "2", title: "끝난 것", date: "2026-12-24", done: true, source: "custom", createdAt: "" },
      { id: "3", title: "휴가", date: "2027-01-09", done: false, source: "custom", createdAt: "", checkpoints: [{ id: "c", title: "머리 자르기", date: "2026-12-23", done: false }] },
    ],
  } as Store;
  assert.deepEqual(nextDate(s, new Date(2026, 11, 23, 22)), { title: "머리 자르기", date: "2026-12-23", left: 0 });
  assert.equal(nextDate(s, new Date(2026, 11, 24))?.title, "휴가");
  assert.equal(nextDate({ version: 1, records: {}, modeHistory: [] }), null);
});

test("오늘 읽을 글은 날마다 바뀌고 같은 날은 같다", () => {
  const l = ["a", "b", "c"];
  assert.equal(pickDaily(l, new Date(2026, 11, 23, 1)), pickDaily(l, new Date(2026, 11, 23, 23)));
  assert.notEqual(pickDaily(l, new Date(2026, 11, 23)), pickDaily(l, new Date(2026, 11, 24)));
  assert.equal(pickDaily([]), undefined);
});
