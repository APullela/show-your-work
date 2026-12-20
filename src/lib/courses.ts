import coursesFile from "../../data/ap-courses.json";
import gradesFile from "../../data/grade-courses.json";
import misconceptionsFile from "../../data/misconceptions.json";

export type Unit = { number: number; title: string; summary: string; examWeight: string | null };
export type Course = { id: string; name: string; category: string; unitLabel: string; units: Unit[]; /** Who takes it, such as "7th grade". AP courses leave it out */ level?: string };

export const courses: Course[] = [...gradesFile.courses, ...coursesFile.courses];
const lists = misconceptionsFile.courses as Record<string, Record<string, string[]>>;

export const getCourse = (id: string) => courses.find((c) => c.id === id);
export const isAP = (courseId: string) => coursesFile.courses.some((c) => c.id === courseId);
/** For the AI, so a fourth grader doesn't sound like a senior. */
export const levelOf = (courseName: string) => courses.find((c) => c.name === courseName)?.level ?? "high school";
export const getUnit = (course: Course, number: number) => course.units.find((u) => u.number === number);
export const getMisconceptions = (courseId: string, unit: number) => lists[courseId]?.[String(unit)];

export function unitName(course: Course, number: number) {
  const unit = getUnit(course, number);
  if (!unit) return `${course.unitLabel} ${number}`;
  return unit.title.startsWith(`${course.unitLabel} ${number}`) ? unit.title : `${course.unitLabel} ${number}: ${unit.title}`;
}
