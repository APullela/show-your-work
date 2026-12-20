import { getCourse, unitName } from "./courses";
import seeds from "../../data/seed-questions.json";

/** Sample notebook pages, with the kind of feedback that gets a student unstuck. */
const WROTE: [name: string, feedback: string][] = [
  ["Kai", "You know exactly what the antibiotic does. Look at line 2 again. Could a few of the bacteria have been different before it arrived?"],
  ["Andre", "You picked the right method. Try it on paper: which letters do you get from 0, 2? Count them."],
  ["Max", "Your carbon path is clear. In line 3, where does a rabbit’s body heat go? Can a plant use it again?"],
];
export const sampleNotebook = WROTE.map(([name, feedback]) => {
  const q = seeds.find((s) => s.studentName === name)!;
  const course = getCourse(q.courseId)!;
  return {
    id: name, at: new Date(0), courseId: q.courseId, unitNumber: q.unitNumber, misconception: q.misconception!, students: [name], prompt: q.prompt,
    line: q.lines[q.wrongLine!].trim(), lineNumber: q.wrongLine! + 1, correction: q.correction, explanation: q.explanation, feedback, goals: 4, times: 1,
    course: course.name, context: `${course.name} · ${unitName(course, q.unitNumber)}`, isCode: q.courseId.includes("computer-science"),
  };
});
