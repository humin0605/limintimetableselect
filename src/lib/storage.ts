import { useEffect, useState, useCallback } from "react";
import type { Course, Plan } from "./types";
import { MAX_PLANS, PLAN_LETTERS } from "./types";

const COURSES_KEY = "tt.courses";
const PLANS_KEY = "tt.plans";

/* -------------------------------------------------------------------------- */
/*  안전한 저장소                                                               */
/*  - 다른 도메인의 <iframe>(예: 티스토리 글 안) 에서는 브라우저 설정에 따라         */
/*    window.localStorage 에 접근하는 것만으로 SecurityError 가 날 수 있습니다.     */
/*  - 그런 경우 앱이 멈추지 않도록 메모리(Map)에 임시로 저장합니다.                  */
/*    (이 경우 새로고침하면 데이터가 사라집니다.)                                  */
/* -------------------------------------------------------------------------- */

const memoryStore = new Map<string, string>();
let cachedStorage: Storage | null | undefined; // undefined = 아직 검사 안 함
let persistent: boolean | null = null; // null = 아직 모름(서버 렌더링 중)
const persistListeners = new Set<(value: boolean) => void>();

function setPersistent(value: boolean) {
  if (persistent === value) return;
  persistent = value;
  persistListeners.forEach((fn) => fn(value));
}

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  if (cachedStorage !== undefined) return cachedStorage;
  try {
    const ls = window.localStorage; // 접근 자체가 예외를 던질 수 있음
    const probe = "__tt_probe__";
    ls.setItem(probe, "1");
    ls.removeItem(probe);
    cachedStorage = ls;
    setPersistent(true);
  } catch {
    cachedStorage = null;
    setPersistent(false);
  }
  return cachedStorage;
}

function readRaw(key: string): string | null {
  // 메모리에 최신 값이 있으면 그것을 우선 사용 (localStorage 쓰기가 실패했을 수도 있으므로)
  if (memoryStore.has(key)) return memoryStore.get(key) ?? null;
  const ls = getLocalStorage();
  if (!ls) return null;
  try {
    return ls.getItem(key);
  } catch {
    setPersistent(false);
    return null;
  }
}

function read<T>(key: string, fallback: T, validate: (v: unknown) => T): T {
  if (typeof window === "undefined") return fallback;
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return validate(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  let json: string;
  try {
    json = JSON.stringify(value);
  } catch {
    return;
  }
  memoryStore.set(key, json); // 항상 메모리에도 보관 → 페이지 이동 시 유지
  const ls = getLocalStorage();
  if (!ls) return;
  try {
    ls.setItem(key, json);
  } catch {
    // 용량 초과, 차단 등 → 메모리 모드로 계속 동작
    setPersistent(false);
  }
}

/** 브라우저에 데이터가 영구 저장되는지 여부. null 이면 아직 확인 전. */
export function useStoragePersistent(): boolean | null {
  const [value, setValue] = useState<boolean | null>(null);
  useEffect(() => {
    getLocalStorage();
    setValue(persistent);
    persistListeners.add(setValue);
    return () => {
      persistListeners.delete(setValue);
    };
  }, []);
  return value;
}

/* ------------------------------ 데이터 검증 ------------------------------ */

const VALID_DAYS = new Set(["MON", "TUE", "WED", "THU", "FRI"]);
const TIME_RE = /^\d{2}:\d{2}$/;

function validateCourses(v: unknown): Course[] {
  if (!Array.isArray(v)) return [];
  return v.filter((c): c is Course => {
    if (!c || typeof c !== "object") return false;
    const o = c as Record<string, unknown>;
    return (
      typeof o.id === "string" &&
      typeof o.name === "string" &&
      Array.isArray(o.days) &&
      o.days.every((d) => typeof d === "string" && VALID_DAYS.has(d)) &&
      typeof o.start === "string" &&
      TIME_RE.test(o.start) &&
      typeof o.end === "string" &&
      TIME_RE.test(o.end) &&
      typeof o.color === "number"
    );
  });
}

function validatePlans(v: unknown): Plan[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((p): p is Plan => {
      if (!p || typeof p !== "object") return false;
      const o = p as Record<string, unknown>;
      return typeof o.id === "string" && typeof o.name === "string" && Array.isArray(o.courseIds);
    })
    .map((p) => ({ ...p, courseIds: p.courseIds.filter((id) => typeof id === "string") }));
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

/* --------------------------------- 훅 --------------------------------- */

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCourses(read<Course[]>(COURSES_KEY, [], validateCourses));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) write(COURSES_KEY, courses);
  }, [courses, hydrated]);

  const addCourse = useCallback((c: Omit<Course, "id">) => {
    setCourses((prev) => [...prev, { ...c, id: uid() }]);
  }, []);
  const updateCourse = useCallback((id: string, patch: Partial<Course>) => {
    setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);
  const removeCourse = useCallback((id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  }, []);
  const reorderCourses = useCallback((ids: string[]) => {
    setCourses((prev) => {
      const byId = new Map(prev.map((c) => [c.id, c]));
      return ids.map((id) => byId.get(id)).filter((c): c is Course => Boolean(c));
    });
  }, []);

  return { courses, addCourse, updateCourse, removeCourse, reorderCourses, hydrated };
}

export function usePlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setPlans(read<Plan[]>(PLANS_KEY, [], validatePlans));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) write(PLANS_KEY, plans);
  }, [plans, hydrated]);

  const addPlan = useCallback(() => {
    setPlans((prev) => {
      if (prev.length >= MAX_PLANS) return prev;
      // 비어 있는 첫 글자를 사용 (A안을 지운 뒤 새로 만들면 다시 A안)
      const used = new Set(prev.map((p) => p.name));
      const letter = PLAN_LETTERS.find((l) => !used.has(`${l}안`)) ?? PLAN_LETTERS[prev.length];
      return [...prev, { id: uid(), name: `${letter}안`, courseIds: [] }];
    });
  }, []);
  const updatePlan = useCallback((id: string, patch: Partial<Plan>) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);
  const removePlan = useCallback((id: string) => {
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);
  const toggleCourse = useCallback((planId: string, courseId: string) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.id !== planId
          ? p
          : {
              ...p,
              courseIds: p.courseIds.includes(courseId)
                ? p.courseIds.filter((c) => c !== courseId)
                : [...p.courseIds, courseId],
            },
      ),
    );
  }, []);
  // 강의를 삭제하면 모든 시간표에서도 빼기
  const purgeCourse = useCallback((courseId: string) => {
    setPlans((prev) =>
      prev.map((p) => ({ ...p, courseIds: p.courseIds.filter((c) => c !== courseId) })),
    );
  }, []);

  return { plans, addPlan, updatePlan, removePlan, toggleCourse, purgeCourse, hydrated };
}
