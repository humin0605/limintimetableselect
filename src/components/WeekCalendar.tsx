import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { PopoverAnchor } from "@/components/ui/popover";
import type { Course, Day } from "@/lib/types";
import { DAYS, DAY_LABEL } from "@/lib/types";
import { GRID_END, GRID_START, SLOT, toMinutes } from "@/lib/schedule";
import type { CourseDraft } from "@/components/CourseEditor";

/* ------------------------------------------------------------------ */
/*  시간 표시 도우미 (구글 캘린더처럼 "오후 1시~3시" 형식)                  */
/* ------------------------------------------------------------------ */

export function koTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ampm = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}시${m ? ` ${m}분` : ""}`;
}

export function koRange(start: number, end: number): string {
  const a = koTime(start);
  const b = koTime(end);
  // 둘 다 오후면 "오후 1시~3시" 처럼 뒤쪽 오전/오후 생략
  return a.slice(0, 2) === b.slice(0, 2) ? `${a}~${b.slice(3)}` : `${a}~${b}`;
}

/* ------------------------------------------------------------------ */
/*  겹치는 강의를 나란히 배치하기 위한 열 계산                             */
/* ------------------------------------------------------------------ */

interface Span {
  key: string;
  start: number;
  end: number;
}

function layoutDay<T extends Span>(items: T[]): (T & { col: number; cols: number })[] {
  const sorted = [...items].sort(
    (a, b) => a.start - b.start || b.end - b.start - (a.end - a.start),
  );
  const out: (T & { col: number; cols: number })[] = [];
  let cluster: (T & { col: number })[] = [];
  let colEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    for (const it of cluster) out.push({ ...it, cols: colEnds.length });
    cluster = [];
    colEnds = [];
    clusterEnd = -1;
  };

  for (const it of sorted) {
    if (cluster.length && it.start >= clusterEnd) flush();
    let col = colEnds.findIndex((e) => e <= it.start);
    if (col === -1) {
      col = colEnds.length;
      colEnds.push(it.end);
    } else {
      colEnds[col] = it.end;
    }
    cluster.push({ ...it, col });
    clusterEnd = Math.max(clusterEnd, it.end);
  }
  flush();
  return out;
}

/* ------------------------------------------------------------------ */
/*  주간 캘린더                                                         */
/* ------------------------------------------------------------------ */

const ROW = 24; // 30분 한 칸의 높이(px)
const ROWS = (GRID_END - GRID_START) / SLOT;
const BODY_HEIGHT = ROWS * ROW;
const HOURS: number[] = [];
for (let m = GRID_START; m <= GRID_END; m += 60) HOURS.push(m);

const JS_DAY_TO_DAY: Record<number, Day | undefined> = {
  1: "MON",
  2: "TUE",
  3: "WED",
  4: "THU",
  5: "FRI",
};

const minToY = (min: number) => ((min - GRID_START) / SLOT) * ROW;

export interface CalendarAnchor {
  day: Day;
  start: number; // 분
  end: number; // 분
}

interface Props {
  courses: Course[];
  /** 수정 중인 강의는 원본 대신 draft 미리보기로 보여줌 */
  hiddenCourseId?: string | null;
  /** 입력 중인 강의 미리보기 */
  draft?: CourseDraft | null;
  /** 팝업이 붙을 위치 */
  anchor?: CalendarAnchor | null;
  /** 드래그(또는 모바일 탭)로 시간대를 고르면 호출 */
  onSelectRange: (day: Day, start: number, end: number) => void;
  /** 등록된 강의 블록을 누르면 호출 */
  onCourseClick: (course: Course, day: Day) => void;
}

interface DragState {
  day: Day;
  from: number; // 칸 번호
  to: number;
  /** 강의 블록 위에서 시작했다면 그 강의 id (움직이지 않고 떼면 '수정'으로 처리) */
  fromCourseId?: string;
  moved: boolean;
}

interface TouchState {
  day: Day;
  slot: number;
  x: number;
  y: number;
}

type Item = Span & { course?: Course; isDraft?: boolean };

export function WeekCalendar({
  courses,
  hiddenCourseId,
  draft,
  anchor,
  onSelectRange,
  onCourseClick,
}: Props) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;
  const touchRef = useRef<TouchState | null>(null);
  // 마우스 드래그를 끝낸 직후 블록의 click 이벤트가 한 번 더 오는 것을 막기 위한 표시
  const suppressClickRef = useRef(false);
  const [today, setToday] = useState<Day | undefined>();

  useEffect(() => {
    setToday(JS_DAY_TO_DAY[new Date().getDay()]);
  }, []);

  // 드래그 중 ESC 로 취소
  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrag(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drag]);

  const slotAt = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const slot = Math.floor((e.clientY - rect.top) / ROW);
    return Math.min(Math.max(slot, 0), ROWS - 1);
  };

  const finish = (day: Day, a: number, b: number) => {
    const from = Math.min(a, b);
    let to = Math.max(a, b) + 1;
    // 클릭(또는 탭)만 했으면 기본 1시간
    if (a === b) to = Math.min(from + 2, ROWS);
    onSelectRange(day, GRID_START + from * SLOT, GRID_START + to * SLOT);
  };

  const handlers = (day: Day) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      const block = (e.target as HTMLElement).closest<HTMLElement>("[data-course-block]");
      const slot = slotAt(e);
      if (e.pointerType === "touch") {
        // 모바일: 스크롤을 막지 않도록 빈 칸 '탭'으로만 선택 (블록 탭은 onClick 으로 수정)
        if (!block) touchRef.current = { day, slot, x: e.clientX, y: e.clientY };
        return;
      }
      // 마우스: 강의 블록 위에서 시작해도 드래그하면 '겹치는 새 강의'를 만들 수 있음
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({
        day,
        from: slot,
        to: slot,
        fromCourseId: block?.dataset.courseId,
        moved: false,
      });
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (d && d.day === day) {
        const s = slotAt(e);
        if (s !== d.to) setDrag({ ...d, to: s, moved: true });
      }
      const t = touchRef.current;
      if (t && (Math.abs(e.clientX - t.x) > 10 || Math.abs(e.clientY - t.y) > 10)) {
        touchRef.current = null; // 스크롤로 판단
      }
    },
    onPointerUp: () => {
      const d = dragRef.current;
      if (d && d.day === day) {
        setDrag(null);
        suppressClickRef.current = true;
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
        const clicked = d.fromCourseId && !d.moved && d.from === d.to;
        const course = clicked ? courses.find((c) => c.id === d.fromCourseId) : undefined;
        if (course) onCourseClick(course, day);
        else finish(day, d.from, d.to);
        return;
      }
      const t = touchRef.current;
      if (t && t.day === day) {
        touchRef.current = null;
        finish(day, t.slot, t.slot);
      }
    },
    onPointerCancel: () => {
      setDrag(null);
      touchRef.current = null;
    },
  });

  return (
    <div className="select-none overflow-hidden rounded-xl border border-border bg-card">
      {/* 요일 머리글 */}
      <div className="grid grid-cols-[44px_repeat(5,minmax(0,1fr))] border-b border-border sm:grid-cols-[56px_repeat(5,minmax(0,1fr))]">
        <div />
        {DAYS.map((d) => (
          <div key={d} className="py-2.5 text-center">
            <span
              className={`inline-grid h-9 w-9 place-items-center rounded-full text-base font-semibold sm:text-lg ${
                today === d ? "bg-primary text-primary-foreground" : "text-foreground"
              }`}
            >
              {DAY_LABEL[d]}
            </span>
          </div>
        ))}
      </div>

      {/* 본문 */}
      <div className="grid grid-cols-[44px_repeat(5,minmax(0,1fr))] pt-3 pb-2 sm:grid-cols-[56px_repeat(5,minmax(0,1fr))]">
        {/* 시간 눈금 */}
        <div className="relative" style={{ height: BODY_HEIGHT }}>
          {HOURS.map((m) => (
            <div
              key={m}
              className="absolute right-1.5 -translate-y-1/2 whitespace-nowrap text-[10px] text-muted-foreground sm:right-2 sm:text-[11px]"
              style={{ top: minToY(m) }}
            >
              {koTime(m)}
            </div>
          ))}
        </div>

        {DAYS.map((day) => {
          const items: Item[] = courses
            .filter((c) => c.id !== hiddenCourseId && c.days.includes(day))
            .map((c) => ({
              key: c.id,
              start: Math.max(toMinutes(c.start), GRID_START),
              end: Math.min(toMinutes(c.end), GRID_END),
              course: c,
            }))
            .filter((it) => it.end > it.start);

          if (draft && draft.days.includes(day)) {
            const s = toMinutes(draft.start);
            const e = toMinutes(draft.end);
            if (e > s) items.push({ key: "__draft__", start: s, end: e, isDraft: true });
          }

          const laid = layoutDay(items);
          const dragHere = drag && drag.day === day ? drag : null;

          return (
            <div
              key={day}
              className="relative cursor-crosshair border-l border-border"
              style={{ height: BODY_HEIGHT, touchAction: "pan-y" }}
              {...handlers(day)}
            >
              {/* 가로 줄 */}
              {HOURS.map((m, i) => (
                <div
                  key={m}
                  className="pointer-events-none absolute left-0 right-0 border-t border-border"
                  style={{ top: minToY(m), opacity: i === 0 ? 0.6 : 1 }}
                />
              ))}
              {HOURS.slice(0, -1).map((m) => (
                <div
                  key={`h${m}`}
                  className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-border/60"
                  style={{ top: minToY(m + 30) }}
                />
              ))}

              {/* 팝업 위치 기준점 */}
              {anchor && anchor.day === day && (
                <PopoverAnchor asChild>
                  <div
                    className="pointer-events-none absolute left-0 right-0"
                    style={{
                      top: minToY(anchor.start),
                      height: minToY(anchor.end) - minToY(anchor.start),
                    }}
                  />
                </PopoverAnchor>
              )}

              {/* 강의 블록 (오른쪽 8px 은 비워두어 겹친 시간에도 드래그 가능) */}
              <div className="absolute inset-y-0 left-0 right-2">
                {laid.map((it) => {
                  const top = minToY(it.start) + 1;
                  const height = Math.max(minToY(it.end) - minToY(it.start) - 2, ROW - 2);
                  const leftPct = (it.col / it.cols) * 100;
                  const widthPct = (1 / it.cols) * 100;
                  const color = it.isDraft ? draft!.color : it.course!.color;
                  const name = it.isDraft ? draft!.name.trim() || "(제목 없음)" : it.course!.name;
                  const room = it.isDraft ? draft!.room.trim() : it.course!.room;
                  const style = {
                    top,
                    height,
                    left: `calc(${leftPct}% + 2px)`,
                    width: `calc(${widthPct}% - 3px)`,
                    backgroundColor: `var(--tag-${color})`,
                    color: `var(--tag-${color}-fg)`,
                  };
                  const body = (
                    <>
                      <div className="truncate font-semibold">{name}</div>
                      {height >= 34 && (
                        <div className="truncate opacity-80">{koRange(it.start, it.end)}</div>
                      )}
                      {room && height >= 50 && <div className="truncate opacity-80">{room}</div>}
                    </>
                  );

                  if (it.isDraft) {
                    return (
                      <div
                        key={it.key}
                        data-course-block
                        className="absolute z-10 overflow-hidden rounded-md px-1.5 py-1 text-[11px] leading-tight shadow-lg ring-2 ring-primary"
                        style={style}
                      >
                        {body}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={it.key}
                      type="button"
                      data-course-block
                      data-course-id={it.course!.id}
                      onClick={() => {
                        // 마우스는 onPointerUp 에서 처리함. 여기서는 모바일 탭·키보드(Enter)만 처리
                        if (suppressClickRef.current) return;
                        onCourseClick(it.course!, day);
                      }}
                      className="absolute cursor-pointer overflow-hidden rounded-md px-1.5 py-1 text-left text-[11px] leading-tight shadow-sm ring-1 ring-black/5 transition hover:z-10 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      style={style}
                      title={`${it.course!.name} (${koRange(it.start, it.end)})`}
                    >
                      {body}
                    </button>
                  );
                })}
              </div>

              {/* 드래그 중 미리보기 */}
              {dragHere && (
                <div
                  className="pointer-events-none absolute left-0.5 right-0.5 z-20 overflow-hidden rounded-md bg-primary px-1.5 py-1 text-[11px] leading-tight text-primary-foreground shadow-lg"
                  style={{
                    top: Math.min(dragHere.from, dragHere.to) * ROW + 1,
                    height: (Math.abs(dragHere.to - dragHere.from) + 1) * ROW - 2,
                  }}
                >
                  <div className="font-semibold">(제목 없음)</div>
                  <div className="opacity-90">
                    {koRange(
                      GRID_START + Math.min(dragHere.from, dragHere.to) * SLOT,
                      GRID_START + (Math.max(dragHere.from, dragHere.to) + 1) * SLOT,
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
