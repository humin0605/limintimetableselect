import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { TimetableGrid } from "@/components/TimetableGrid";
import { RiminMark } from "@/components/RiminMark";
import { useCourses, usePlans } from "@/lib/storage";
import { detectConflicts, planCourses } from "@/lib/schedule";
import { DAY_LABEL, MAX_PLANS } from "@/lib/types";

export const Route = createFileRoute("/plans")({
  head: () => ({
    meta: [
      { title: "시간표 만들기 · 리민이의 시간표 비교하기" },
      {
        name: "description",
        content: "최대 5개의 시간표 안을 만들어 강의를 담고 시간 충돌을 확인하세요.",
      },
    ],
  }),
  component: PlansPage,
});

function PlansPage() {
  const { courses } = useCourses();
  const { plans, addPlan, updatePlan, removePlan, toggleCourse } = usePlans();
  const [activeId, setActiveId] = useState<string | null>(null);
  // iframe 안에서는 브라우저 confirm() 창이 막힐 수 있어 화면 안에서 한 번 더 확인합니다.
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
  }, [activeId]);

  useEffect(() => {
    if (plans.length === 0) {
      setActiveId(null);
      return;
    }
    if (!activeId || !plans.find((p) => p.id === activeId)) {
      setActiveId(plans[0].id);
    }
  }, [plans, activeId]);

  const active = plans.find((p) => p.id === activeId) ?? null;
  const activeCourses = active ? planCourses(active, courses) : [];
  const conflicts = active ? detectConflicts(active, courses) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
            시간표 만들기 <RiminMark size={32} />
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            최대 {MAX_PLANS}개의 시간표 안을 만들고 강의 후보를 담아보세요.
          </p>
        </div>
        <Button onClick={addPlan} disabled={plans.length >= MAX_PLANS} className="gap-1.5">
          <Plus className="h-4 w-4" /> 새 시간표
        </Button>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">
            아직 시간표가 없습니다. "새 시간표" 버튼으로 첫 번째 시간표를 만들어보세요.
          </p>
        </div>
      ) : (
        <>
          {/* Plan tabs */}
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {plans.map((p) => {
              const isActive = p.id === activeId;
              return (
                <button
                  key={p.id}
                  onClick={() => setActiveId(p.id)}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/70"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>

          {active && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={active.name}
                  onChange={(e) => updatePlan(active.id, { name: e.target.value })}
                  className="max-w-[220px]"
                />
                {confirmDelete ? (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">"{active.name}"을 삭제할까요?</span>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        removePlan(active.id);
                        setConfirmDelete(false);
                      }}
                    >
                      삭제
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)}>
                      취소
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                    className="gap-1.5"
                  >
                    <Trash2 className="h-4 w-4" /> 시간표 삭제
                  </Button>
                )}
              </div>

              {conflicts.length > 0 && (
                <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  <div className="text-destructive">
                    <p className="font-semibold">시간 충돌</p>
                    <ul className="mt-1 space-y-0.5">
                      {conflicts.map((c, i) => (
                        <li key={i}>
                          {c.a.name} ↔ {c.b.name} ({c.days.map((d) => DAY_LABEL[d]).join("·")})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
                <aside className="space-y-2">
                  <h2 className="text-sm font-semibold text-muted-foreground">강의 담기</h2>
                  {courses.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-card p-4 text-xs text-muted-foreground">
                      먼저 "강의 후보" 페이지에서 강의를 등록하세요.
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {courses.map((c) => {
                        const checked = active.courseIds.includes(c.id);
                        return (
                          <li key={c.id}>
                            <label
                              className={`flex cursor-pointer items-start gap-2 rounded-md border p-2 transition ${
                                checked
                                  ? "border-primary/40 bg-primary/5"
                                  : "border-border bg-card hover:bg-muted"
                              }`}
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleCourse(active.id, c.id)}
                                className="mt-0.5"
                              />
                              <span
                                className="mt-1 h-3 w-3 shrink-0 rounded-sm"
                                style={{ backgroundColor: `var(--tag-${c.color})` }}
                              />
                              <span className="min-w-0 flex-1 text-sm">
                                <span className="block truncate font-medium">{c.name}</span>
                                <span className="block text-xs text-muted-foreground">
                                  {c.days.map((d) => DAY_LABEL[d]).join("·")} {c.start}~{c.end}
                                </span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </aside>

                <div>
                  <TimetableGrid courses={activeCourses} />
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
