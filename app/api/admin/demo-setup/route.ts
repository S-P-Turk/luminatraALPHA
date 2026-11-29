import { NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { requireAdmin } from "@/src/lib/admin-auth";
import { generateJoinCode } from "@/src/lib/join-code";

// Creates the demo accounts and a demo class (Boston University WR 152, a
// first-year writing seminar that allows AI) for pilot demos. Safe to run
// again: it reuses what already exists. Passwords stay unset, so each
// account creates its own password at first sign-in; the admin never
// handles them.

const TEACHER_EMAIL = "exampleprofessor@nowhere.edu";
const STUDENT_EMAIL = "examplestudent@nowhere.edu";
const STUDENT_NAME = "Example Student";
const CLASS_NAME = "WR 152 · Beyond Human Hands: The Rise of AI-Infused Creations";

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

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;

  let teacher = await db.orm.public.Teacher.where({ email: TEACHER_EMAIL }).first();
  if (!teacher) teacher = await db.orm.public.Teacher.create({ email: TEACHER_EMAIL });

  let student = await db.orm.public.Student.where({ email: STUDENT_EMAIL }).first();
  if (!student) student = await db.orm.public.Student.create({ email: STUDENT_EMAIL, name: STUDENT_NAME });

  let cls = await db.orm.public.Class.where({ teacherId: teacher.id, name: CLASS_NAME }).first();
  if (!cls) {
    for (let attempt = 0; attempt < 5 && !cls; attempt++) {
      try {
        cls = await db.orm.public.Class.create({ name: CLASS_NAME, syllabusText: SYLLABUS, teacherId: teacher.id, joinCode: generateJoinCode() });
      } catch {
        if (attempt === 4) return NextResponse.json({ error: "Couldn't create the class." }, { status: 500 });
      }
    }
  }
  if (!cls) return NextResponse.json({ error: "Couldn't create the class." }, { status: 500 });

  for (const a of ASSIGNMENTS) {
    const exists = await db.orm.public.Assignment.where({ classId: cls.id, title: a.title }).first();
    if (!exists) await db.orm.public.Assignment.create({ classId: cls.id, title: a.title, instructions: a.instructions, open: true });
  }

  const enrolled = await db.orm.public.Enrollment.where({ classId: cls.id, studentEmail: STUDENT_EMAIL }).first();
  if (!enrolled) await db.orm.public.Enrollment.create({ classId: cls.id, studentEmail: STUDENT_EMAIL, studentName: STUDENT_NAME });

  return NextResponse.json({
    teacher: TEACHER_EMAIL,
    teacherHasPassword: !!teacher.passwordHash,
    student: STUDENT_EMAIL,
    studentHasPassword: !!student.passwordHash,
    className: CLASS_NAME,
    joinCode: cls.joinCode,
  });
}
