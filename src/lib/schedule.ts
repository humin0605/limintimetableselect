import type { Course, Day, Plan } from "./types";

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function fmtHM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function overlaps(a: Course, b: Course): Day[] {
  const shared = a.days.filter((d) => b.days.includes(d));
  if (shared.length === 0) return [];
  const aS = toMinutes(a.start);
  const aE = toMinutes(a.end);
  const bS = toMinutes(b.start);
  const bE = toMinutes(b.end);
  if (aS < bE && bS < aE) return shared;
  return [];
}

export interface Conflict {
  a: Course;
  b: Course;
  days: Day[];
}

export function detectConflicts(plan: Plan, courses: Course[]): Conflict[] {
  const selected = plan.courseIds
    .map((id) => courses.find((c) => c.id === id))
    .filter((c): c is Course => Boolean(c));
  const conflicts: Conflict[] = [];
  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      const days = overlaps(selected[i], selected[j]);
      if (days.length > 0)
        conflicts.push({ a: selected[i], b: selected[j], days });
    }
  }
  return conflicts;
}

export function planCourses(plan: Plan, courses: Course[]): Course[] {
  return plan.courseIds
    .map((id) => courses.find((c) => c.id === id))
    .filter((c): c is Course => Boolean(c));
}

export const GRID_START = 9 * 60; // 09:00
export const GRID_END = 22 * 60; // 22:00
export const SLOT = 30;

export function tagStyle(color: number): React.CSSProperties {
  return {
    backgroundColor: `var(--tag-${color})`,
    color: `var(--tag-${color}-fg)`,
  };
}