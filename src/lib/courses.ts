import coursesFile from "../../data/ap-courses.json";
import misconceptionsFile from "../../data/misconceptions.json";

export type Unit = { number: number; title: string; summary: string; examWeight: string | null };
export type Course = { id: string; name: string; category: string; unitLabel: string; units: Unit[] };

export const courses: Course[] = coursesFile.courses;
const lists = misconceptionsFile.courses as Record<string, Record<string, string[]>>;

export const getCourse = (id: string) => courses.find((c) => c.id === id);
export const getUnit = (course: Course, number: number) => course.units.find((u) => u.number === number);
export const getMisconceptions = (courseId: string, unit: number) => lists[courseId]?.[String(unit)];
/** Courses with a ready-made misconception list and starter questions. */
export const isReady = (courseId: string) => courseId in lists;

export function unitName(course: Course, number: number) {
  const unit = getUnit(course, number);
  if (!unit) return `${course.unitLabel} ${number}`;
  return unit.title.startsWith(`${course.unitLabel} ${number}`) ? unit.title : `${course.unitLabel} ${number}: ${unit.title}`;
}
