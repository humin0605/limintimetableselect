import { useEffect, useState, useCallback } from "react";
import type { Course, Plan } from "./types";
import { PLAN_LETTERS } from "./types";

const COURSES_KEY = "tt.courses";
const PLANS_KEY = "tt.plans";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCourses(read<Course[]>(COURSES_KEY, []));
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
    setPlans(read<Plan[]>(PLANS_KEY, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) write(PLANS_KEY, plans);
  }, [plans, hydrated]);

  const addPlan = useCallback(() => {
    setPlans((prev) => {
      if (prev.length >= 5) return prev;
      const letter = PLAN_LETTERS[prev.length];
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
  // Remove course ref from all plans when a course is deleted
  const purgeCourse = useCallback((courseId: string) => {
    setPlans((prev) =>
      prev.map((p) => ({ ...p, courseIds: p.courseIds.filter((c) => c !== courseId) })),
    );
  }, []);

  return { plans, addPlan, updatePlan, removePlan, toggleCourse, purgeCourse, hydrated };
}