import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { TimetableGrid, type GridSize } from "@/components/TimetableGrid";
import { RiminMark } from "@/components/RiminMark";
import { useCourses, usePlans } from "@/lib/storage";
import { detectConflicts, planCourses } from "@/lib/schedule";

export const Route = createFileRoute("/compare")({
  head: () => ({
    meta: [
      { title: "비교하기 · 리민이의 시간표 비교하기" },
      {
        name: "description",
        content: "만들어둔 시간표 안을 나란히 놓고 한눈에 비교하세요.",
      },
    ],
  }),
  component: ComparePage,
});

/**
 * 시간표 개수에 맞춰 배치를 바꿉니다.
 *  1개: 한 칸을 크게 / 2개: 반반 / 3개: 3칸 / 4~5개: 작게 나란히
 *  (휴대폰처럼 좁은 화면에서 2개 이상이면 좌우로 넘겨 보기)
 */
function layoutFor(count: number): { grid: string; size: GridSize } {
  if (count <= 1) return { grid: "grid max-w-3xl grid-cols-1", size: "large" };
  if (count === 2) return { grid: "sm:grid sm:grid-cols-1 lg:grid-cols-2", size: "large" };
  if (count === 3) return { grid: "sm:grid sm:grid-cols-2 lg:grid-cols-3", size: "medium" };
  return {
    grid: `sm:grid sm:grid-cols-2 lg:grid-cols-3 ${count === 4 ? "xl:grid-cols-4" : "xl:grid-cols-5"}`,
    size: "small",
  };
}

function ComparePage() {
  const { courses } = useCourses();
  const { plans } = usePlans();
  const layout = layoutFor(plans.length);
  const swipe = plans.length >= 2; // 좁은 화면에서 좌우로 넘기기

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
          시간표 비교 <RiminMark size={32} />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          최대 5개의 시간표를 나란히 놓고 비교할 수 있습니다.
        </p>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">
            비교할 시간표가 없습니다.{" "}
            <Link to="/plans" className="font-semibold text-primary underline">
              시간표 만들기
            </Link>
            에서 먼저 만들어주세요.
          </p>
        </div>
      ) : (
        <div
          className={`gap-4 ${layout.grid} ${
            swipe
              ? "-mx-4 flex snap-x snap-mandatory overflow-x-auto px-4 pb-4 sm:mx-0 sm:snap-none sm:overflow-visible sm:px-0 sm:pb-0"
              : ""
          }`}
        >
          {plans.map((p) => {
            const pcs = planCourses(p, courses);
            const conflicts = detectConflicts(p, courses);
            return (
              <div
                key={p.id}
                className={`min-w-0 space-y-2 ${swipe ? "w-[85vw] shrink-0 snap-center sm:w-auto sm:shrink" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-sm font-bold">{p.name}</h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      conflicts.length > 0
                        ? "bg-destructive/10 text-destructive"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {conflicts.length > 0 ? (
                      <>
                        <AlertTriangle className="h-3 w-3" /> 충돌 {conflicts.length}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> 정상
                      </>
                    )}
                  </span>
                </div>
                <TimetableGrid courses={pcs} size={layout.size} />
                <p className="text-xs text-muted-foreground">강의 {pcs.length}개</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
