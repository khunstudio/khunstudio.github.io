import type { Metadata } from "next";
import { GoalsView } from "./goals-view";

export const metadata: Metadata = {
  title: "GOALS · 버킷리스트",
  description: "입대일 · 전역일 · 목표일까지 남은 기간에 맞춘 추천과 버킷리스트. 휴가 · 전역 · 면접 날짜를 넣으면 그날까지 준비할 일을 하루에 하나씩 알려줘요.",
};

export default function GoalsPage() {
  return <GoalsView />;
}
