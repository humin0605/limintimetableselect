import type { Course, Day } from "@/lib/types";
import { DAYS, DAY_LABEL } from "@/lib/types";
import { GRID_END, GRID_START, SLOT, fmtHM, overlaps, toMinutes } from "@/lib/schedule";

/**
 * 시간표 크기
 *  - large : 기본 (시간표 만들기, 비교 화면에 1~2개일 때)
 *  - medium: 비교 화면에 3개일 때
 *  - small : 비교 화면에 4~5개일 때
 */
export type GridSize = "large" | "medium" | "small";

const SIZE = {
  large: {
    row: 28,
    gutter: 48,
    minW: "min-w-[480px]",
    day: "py-2 text-sm",
    label: "text-xs",
    block: "text-xs leading-snug",
    room: true,
  },
  medium: {
    row: 20,
    gutter: 40,
    minW: "min-w-[300px]",
    day: "py-1.5 text-xs",
    label: "text-[10px]",
    block: "text-[11px] leading-tight",
    room: true,
  },
  small: {
    row: 12,
    gutter: 32,
    minW: "min-w-[240px]",
    day: "py-1 text-[10px]",
    label: "text-[9px]",
    block: "text-[9px] leading-tight",
    room: false,
  },
} as const;

interface Props {
  courses: Course[];
  /** 예전 방식 호환용: compact 이면 small 크기 */
  compact?: boolean;
  size?: GridSize;
}

export function TimetableGrid({ courses, compact = false, size }: Props) {
  const S = SIZE[size ?? (compact ? "small" : "large")];
  const totalMins = GRID_END - GRID_START;
  const rows = totalMins / SLOT;
  const rowHeight = S.row; // px per 30-min slot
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
        // pb-2: 맨 아래 "22:00" 글자가 칸 밖으로 삐져나와 세로 스크롤바가 생기지 않도록 여백
        className={`grid pb-2 ${S.minW}`}
        style={{ gridTemplateColumns: `${S.gutter}px repeat(5, 1fr)` }}
      >
        {/* Header */}
        <div className="sticky left-0 z-10 border-b border-r border-border bg-card" />
        {DAYS.map((d) => (
          <div
            key={d}
            className={`border-b border-r border-border bg-card text-center font-medium ${S.day}`}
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
              className={`absolute -translate-y-1/2 pl-1 text-muted-foreground ${S.label}`}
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
                    className={`absolute left-0.5 right-0.5 overflow-hidden rounded-md px-1 py-0.5 ${S.block} ${
                      isConflict ? "ring-2 ring-destructive" : ""
                    }`}
                    style={{
                      top,
                      height: Math.max(height, rowHeight),
                      backgroundColor: `var(--tag-${c.color})`,
                      color: `var(--tag-${c.color}-fg)`,
                    }}
                    title={`${c.name} (${c.start}~${c.end})`}
                  >
                    <div className="truncate font-semibold">{c.name}</div>
                    {S.room && c.room && <div className="truncate opacity-80">{c.room}</div>}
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
