import type { Course, Day } from "@/lib/types";
import { DAYS, DAY_LABEL } from "@/lib/types";
import {
  GRID_END,
  GRID_START,
  SLOT,
  fmtHM,
  overlaps,
  toMinutes,
} from "@/lib/schedule";

interface Props {
  courses: Course[];
  compact?: boolean;
}

export function TimetableGrid({ courses, compact = false }: Props) {
  const totalMins = GRID_END - GRID_START;
  const rows = totalMins / SLOT;
  const rowHeight = compact ? 12 : 28; // px per 30-min slot
  const gridHeight = rows * rowHeight;

  const hourMarks: number[] = [];
  for (let m = GRID_START; m <= GRID_END; m += 60) hourMarks.push(m);

  // conflict map: courseId -> days it conflicts
  const conflictDays = new Map<string, Set<Day>>();
  for (let i = 0; i < courses.length; i++) {
    for (let j = i + 1; j < courses.length; j++) {
      const days = overlaps(courses[i], courses[j]);
      if (days.length) {
        for (const c of [courses[i], courses[j]]) {
          const set = conflictDays.get(c.id) ?? new Set<Day>();
          days.forEach((d) => set.add(d));
          conflictDays.set(c.id, set);
        }
      }
    }
  }

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border bg-card">
      <div
        className="grid min-w-[520px]"
        style={{ gridTemplateColumns: `${compact ? 32 : 48}px repeat(5, 1fr)` }}
      >
        {/* Header */}
        <div className="sticky left-0 z-10 border-b border-r border-border bg-card" />
        {DAYS.map((d) => (
          <div
            key={d}
            className={`border-b border-r border-border bg-card text-center font-medium ${
              compact ? "py-1 text-[10px]" : "py-2 text-sm"
            }`}
          >
            {DAY_LABEL[d]}
          </div>
        ))}

        {/* Time gutter + columns */}
        <div
          className="sticky left-0 z-10 border-r border-border bg-card"
          style={{ height: gridHeight }}
        >
          {hourMarks.map((m) => (
            <div
              key={m}
              className={`absolute -translate-y-1/2 pl-1 text-muted-foreground ${
                compact ? "text-[9px]" : "text-xs"
              }`}
              style={{ top: ((m - GRID_START) / SLOT) * rowHeight }}
            >
              {fmtHM(m)}
            </div>
          ))}
        </div>

        {DAYS.map((day) => {
          const dayCourses = courses.filter((c) => c.days.includes(day));
          return (
            <div
              key={day}
              className="relative border-r border-border"
              style={{ height: gridHeight }}
            >
              {/* hour lines */}
              {hourMarks.slice(1, -1).map((m) => (
                <div
                  key={m}
                  className="absolute left-0 right-0 border-t border-border/60"
                  style={{ top: ((m - GRID_START) / SLOT) * rowHeight }}
                />
              ))}
              {dayCourses.map((c) => {
                const startMin = Math.max(toMinutes(c.start), GRID_START);
                const endMin = Math.min(toMinutes(c.end), GRID_END);
                const top = ((startMin - GRID_START) / SLOT) * rowHeight;
                const height = ((endMin - startMin) / SLOT) * rowHeight;
                const isConflict = conflictDays.get(c.id)?.has(day);
                return (
                  <div
                    key={c.id + day}
                    className={`absolute left-0.5 right-0.5 overflow-hidden rounded-md px-1 py-0.5 ${
                      compact ? "text-[9px] leading-tight" : "text-xs leading-snug"
                    } ${isConflict ? "ring-2 ring-destructive" : ""}`}
                    style={{
                      top,
                      height: Math.max(height, rowHeight),
                      backgroundColor: `var(--tag-${c.color})`,
                      color: `var(--tag-${c.color}-fg)`,
                    }}
                    title={`${c.name} (${c.start}~${c.end})`}
                  >
                    <div className="truncate font-semibold">{c.name}</div>
                    {!compact && c.room && (
                      <div className="truncate opacity-80">{c.room}</div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}