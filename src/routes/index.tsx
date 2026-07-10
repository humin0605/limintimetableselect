import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, LayoutGrid, ListPlus, SplitSquareHorizontal } from "lucide-react";
import { RiminMark } from "@/components/RiminMark";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="space-y-16">
      <section className="pt-4 sm:pt-10">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">
          For 대학생
        </p>
        <h1 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
          수강신청 전에,
          <br />
          시간표 <span className="text-primary">5개</span>를 나란히 비교하세요.
          <RiminMark size={44} className="ml-2 sm:size-14" />
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          강의 후보를 한 번 입력해두고, A안·B안·C안·D안·E안까지 조합을 바꿔가며
          시간 충돌 없이 완벽한 시간표를 찾아보세요.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            시작하기 <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/compare"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            비교 화면 보기
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: ListPlus,
            title: "1. 강의 후보 등록",
            desc: "관심 강의를 요일·시간·강의실과 색상 태그로 저장.",
          },
          {
            icon: LayoutGrid,
            title: "2. 시간표 조합",
            desc: "A~E안까지 최대 5개의 시간표에 원하는 강의를 담아보기.",
          },
          {
            icon: SplitSquareHorizontal,
            title: "3. 나란히 비교",
            desc: "시간 충돌은 빨간색으로, 5개 시간표를 한 화면에서.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-lg border border-border bg-card p-5"
          >
            <f.icon className="h-5 w-5 text-primary" />
            <h3 className="mt-4 text-base font-bold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
