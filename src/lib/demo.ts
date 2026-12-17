import { db } from "@/src/prisma/db";
import { generateJoinCode } from "@/src/lib/join-code";

// The demo world: a shared demo professor who owns a WR 152 class (adapted
// from Boston University's published syllabus, AI allowed), with two open
// assignments. Used by the "Try it" sign-in buttons and the admin demo setup.
// Everything is created on demand and reused, so it's safe to call often.
// Set DEMO_SIGN_IN=off in Vercel to hide the sign-in buttons.

export { DEMO_SIGN_IN } from "./demo-flag";

export const TEACHER_EMAIL = "exampleprofessor@nowhere.edu";
export const STUDENT_EMAIL = "examplestudent@nowhere.edu";

/** The shared demo professor: anyone on the internet can sign in as them, so
 *  they must not be able to delete the shared class or change its join code. */
export const isDemoTeacher = (email: string) => email === TEACHER_EMAIL;
export const DEMO_BLOCKED = "That isn't available in the demo account.";
export const STUDENT_NAME = "Example Student";
export const CLASS_NAME = "WR 152 · Beyond Human Hands: The Rise of AI-Infused Creations";

const SYLLABUS = `WR 152: Writing, Research & Inquiry with Digital/Multimedia Expression
Section: Beyond Human Hands: The Rise of AI-Infused Creations
Spring semester · 4 credits
(Adapted from Boston University's published WR 152 syllabus, Dr. Pary Fassihi, Spring 2025, for demo use.)

Course description
Research driven by curiosity. Students choose and refine a topic, write research questions, and answer them with scholarly and non-scholarly sources, then analyze and create media such as podcasts, websites and artwork. This section studies generative AI: its history, technical foundations, ethics, and what it means for writing and creativity.

Major assignments
- Research Prospectus (assigned Week 3, due Week 5)
- Annotated Bibliography (assigned Week 5, due Week 10)
- Research Paper: draft due Week 11; final version due Week 13, 8-10 pages with at least one non-text media element (image, audio, video or data visualization)
- Video Essay remediating the research paper: proposal Week 13, rough draft Week 14, screening Week 15
- Reflections in Weeks 7, 9 and 11; final reflection and portfolio in Week 15

Grading
Ungrading: no individual assignment receives a grade. Students track completed work on a shared grading sheet; everyone who participates and completes all work on time earns an A. Late work uses a 3-day time bank.

AI policy
Writing Program rule: generative AI may be used to generate ideas, words, designs or other work only when that use has been authorized. Two uses need no citation: looking up or translating terms or vocabulary (not translating whole papers), and getting feedback on whether grammar and usage follow standard academic English.
This section: ChatGPT and other generative AI tools are actively used in this course, and a ChatGPT subscription is required. You may use AI for up to 50% of an essay's content, but every passage of AI-generated text must be marked in blue font. Cite AI tools as the instructor directs (MLA, APA or Chicago). Violations carry escalating penalties, from a warning and required revision up to failing the course, and plagiarism is handled under the Academic Conduct Code.`;

const ASSIGNMENTS = [
  {
    title: "Annotated Bibliography",
    instructions:
      "Annotate at least eight sources (at least four scholarly) for your research question about generative AI. For each: a full citation, a 150-200 word summary of the source's argument, and a sentence on how you will use it in your paper. Mark any AI-generated text in blue and cite the tool.",
  },
  {
    title: "Research Paper",
    instructions:
      "An 8-10 page research paper answering your research question about generative AI and society, using the sources from your annotated bibliography and at least one non-text media element (image, audio, video or data visualization). AI may produce up to 50% of the content; mark all AI-generated text in blue and cite the tool.",
  },
];


/** The demo professor and class, created if missing. */
export async function ensureDemoWorld() {
  let teacher = await db.orm.public.Teacher.where({ email: TEACHER_EMAIL }).first();
  if (!teacher) teacher = await db.orm.public.Teacher.create({ email: TEACHER_EMAIL });

  let cls = await db.orm.public.Class.where({ teacherId: teacher.id, name: CLASS_NAME }).first();
  for (let attempt = 0; attempt < 5 && !cls; attempt++) {
    try {
      cls = await db.orm.public.Class.create({ name: CLASS_NAME, syllabusText: SYLLABUS, teacherId: teacher.id, joinCode: generateJoinCode() });
    } catch {
      cls = await db.orm.public.Class.where({ teacherId: teacher.id, name: CLASS_NAME }).first();
    }
  }
  if (!cls) throw new Error("Couldn't create the demo class.");

  for (const a of ASSIGNMENTS) {
    const exists = await db.orm.public.Assignment.where({ classId: cls.id, title: a.title }).first();
    if (!exists) await db.orm.public.Assignment.create({ classId: cls.id, title: a.title, instructions: a.instructions, open: true });
  }
  return { teacher, cls };
}

/** A student account, created if missing, and enrolled in a class if one is given. */
export async function ensureDemoStudent(email: string, name: string, classId?: number) {
  let student = await db.orm.public.Student.where({ email }).first();
  if (!student) student = await db.orm.public.Student.create({ email, name });
  if (classId != null) {
    const enrolled = await db.orm.public.Enrollment.where({ classId, studentEmail: email }).first();
    if (!enrolled) await db.orm.public.Enrollment.create({ classId, studentEmail: email, studentName: student.name });
  }
  return student;
}

const DEMO_STUDENT = /^demo-[0-9a-f]{6}@nowhere\.edu$/;

/**
 * Removes the one-click demo students (demo-xxxxxx@nowhere.edu) from the WR
 * 152 demo class. Only their enrollment goes; their accounts and any work
 * they submitted stay, as when a student leaves a class.
 */
export async function removeDemoStudentsFromClass(): Promise<number> {
  const teacher = await db.orm.public.Teacher.where({ email: TEACHER_EMAIL }).first();
  if (!teacher) return 0;
  const cls = await db.orm.public.Class.where({ teacherId: teacher.id, name: CLASS_NAME }).first();
  if (!cls) return 0;
  const rows = await db.orm.public.Enrollment.where({ classId: cls.id }).select("studentEmail").all();
  let removed = 0;
  for (const r of rows) {
    if (!DEMO_STUDENT.test(r.studentEmail)) continue;
    removed += await db.orm.public.Enrollment.where({ classId: cls.id, studentEmail: r.studentEmail }).deleteAndCount();
  }
  return removed;
}
