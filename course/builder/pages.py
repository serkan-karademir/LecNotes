from __future__ import annotations

import html
import re

from .shell import page_shell


COURSE_QA = [
    (
        "What is effective learning?",
        "Effectiveness is the degree to which a process delivers a desired outcome, which is to me to see my students as high-caliber members of the professional and academic community, even more rewardingly to see my former students as people bringing positive change to the society.",
    ),
    (
        "What is effective learning from the perspective of a student?",
        "That depends a good deal on where you want to get to. See the previous Q/A to form your personal answer.",
    ),
    ("Should I attend each class hour?", "There is a strong association between performance and attendance."),
    (
        "So, showing up in class is enough, right?",
        "To attend does not only mean to show up; it rather has a connotation with to come to class prepared and to participate.",
    ),
    (
        "Is classroom a boring environment?",
        "No, as long as everyone behaves with basic politeness and civility. An informal atmosphere is acceptable as long as it is orderly.",
    ),
    (
        "I have a good memory; can I rely on it?",
        "Memorization has some role in triggering your learning, but it should eventually be replaced with a full command of the subject matter.",
    ),
    ("How long should I study?", "See the previous Q/A."),
    (
        "What gear do I need?",
        "Each student is suggested to have a traditional notebook and pencil, or a tablet with notetaking capacity, and a calculator for exams.",
    ),
    (
        "I will never cheat. But what happens to cheaters?",
        "Cheating and plagiarism are unfair and may be penalized at a minimum with failing the course and at a maximum with suspension.",
    ),
    (
        "Is there an AI policy?",
        "ECON 221 and ECON 222 do not employ AI in teaching. However, students may assist themselves with AI while they are studying the subject matter. The homework descriptions will specifically inform you on whether to use AI.",
    ),
]


BLOOM_ITEMS = [
    ("Knowledge", "recognizing or recalling information; memorization, something so much of a short-term"),
    ("Comprehension", "organizing and arranging material mentally; grasping a topic; collecting together a battery of information and ideas"),
    ("Application", "applying the previously learned to reach an answer"),
    ("Analysis", "thinking critically and in depth; solving problems"),
    ("Synthesis", "thinking creatively to present something original; producing original communications, making predictions and solving problems"),
    ("Evaluation", "judging the value or validity of an idea, a solution to a problem, or an aesthetic work; offering an opinion on an issue through objective criteria, standards, or personal values"),
]


ALICE_QUOTE = """
      <blockquote class="alice-quote">
        <p>&lsquo;Would you tell me, please, which way I ought to go from here?&rsquo;</p>
        <p>&lsquo;That depends a good deal on where you want to get to,&rsquo; said the Cat.</p>
        <p>&lsquo;I don't much care where--&rsquo; said Alice.</p>
        <p>&lsquo;Then it doesn't matter which way you go,&rsquo; said the Cat.</p>
        <p>&lsquo;--so long as I get SOMEWHERE,&rsquo; Alice added as an explanation.</p>
        <p>&lsquo;Oh, you're sure to do that,&rsquo; said the Cat, &lsquo;if you only walk long enough.&rsquo;</p>
        <footer>Alice&rsquo;s Adventures in Wonderland, Lewis Carroll</footer>
      </blockquote>
"""


EXAM_RULES = [
    "STUDENTS are responsible for everything covered in class and recitations up to and including the last lecture/recitation.",
    "PROCTORS are expected in FEASS A-108 15 minutes before the exam's start. Regarding the exchange of posts among PROCTORS, make sure Ms. Özlem Eraslan has been informed in a timely fashion. On exam day only, directly call +905325435888 for emergencies.",
    "STUDENTS are not to be admitted to exam without their STUDENT ID card.",
    "PROCTORS: exam dates and times are as announced; the STUDENTS are to be seated according to section information, grades and exam seating files.",
    "Duration is 75 minutes for midterms and 105 minutes for finals. STUDENTS cannot leave the room in the first 30 minutes and not to be admitted after that.",
    "There is no restroom allowance, except for those with officially documented chronic medical conditions.",
    "Books and notes are not allowed. Each STUDENT can use a cheat sheet: the four-page sheet provided by the instructor, and one personal A4 sheet written only by the student. Personal cheat sheets are checked during the exam, and noncompliant sheets are confiscated.",
    "STUDENTS' use of standalone calculators is allowed. Use of other devices is not allowed.",
    "Exchange of calculators, stationery and formula sheets between STUDENTS is not allowed.",
    "STUDENTS are not to use the back sides of exam sheets; responses on back sides are not to be graded.",
    "STUDENTS are not to remove the staples of exam sets under any circumstances.",
    "STUDENTS will not ask any questions during the exam. PROCTORS will not answer STUDENTS' questions of any sort.",
    "STUDENTS are not to leave the exam room without submitting their work and signing the attendance list.",
    "By the end of the exam, PROCTORS are to dispose of unused exam sets, and to make sure that number of people on the attendance list and the number of exam papers submitted match. Upon the submission of exam papers and attendance lists to FEASS A-108 the duties of PROCTORS end.",
    "Exam results are to be announced in two weeks' time after the exam date. Until then, no correspondences from STUDENTS regarding the exam are expected.",
]


def render_qa() -> str:
    rows = []
    for question, answer in COURSE_QA:
        rows.append(
            f"""
            <article class="qa-item">
              <p><span class="question-label">Question:</span> {html.escape(question)}</p>
              <p class="answer-line"><span class="answer-label">Answer:</span> {html.escape(answer)}</p>
            </article>
            """
        )
        if question.startswith("I have a good memory"):
            bloom_html = "\n".join(
                f'<li><strong>{html.escape(term)}:</strong> {html.escape(description)}</li>'
                for term, description in BLOOM_ITEMS
            )
            rows.append(
                f"""
                <div class="bloom-official">
                  <ol class="bloom-list">
                    {bloom_html}
                  </ol>
                  <p>Based on this, every course has a pre-designed target complexity over the Knowledge-to-Evaluation spectrum. ECON 221 reaches mostly up to Application and partly Analysis, while ECON 222 reaches up to Synthesis and Evaluation.</p>
                </div>
                """
            )
    return "\n".join(rows)


def format_exam_rule(rule: str) -> str:
    escaped = html.escape(rule)
    escaped = re.sub(
        r"\b(STUDENTS|STUDENT)\b",
        r'<span class="student-keyword">\1</span>',
        escaped,
    )
    return re.sub(
        r"\b(PROCTORS)\b",
        r'<span class="proctor-keyword">\1</span>',
        escaped,
    )


def write_index(out_dir, materials: list[dict[str, str]]) -> None:
    qa_html = render_qa()
    exam_html = "\n".join(f"<li>{format_exam_rule(rule)}</li>" for rule in EXAM_RULES)

    body = f"""
    <section class="course-hero">
      <p class="eyebrow">FOR ECON 221 Probability and Statistical Distributions &amp; ECON 222 Statistical Estimation and Inference</p>
      <h1>Course Information</h1>
      <div class="course-hero-grid">
        {ALICE_QUOTE}
        <div class="syllabus-stack" id="syllabus">
          <a class="syllabus-card" href="https://stars.bilkent.edu.tr/syllabus/view/ECON/221">
            <strong>ECON 221 <span>syllabus</span></strong>
            <span>Probability and Statistical Distributions</span>
          </a>
          <a class="syllabus-card" href="https://stars.bilkent.edu.tr/syllabus/view/ECON/222">
            <strong>ECON 222 <span>syllabus</span></strong>
            <span>Statistical Estimation and Inference</span>
          </a>
        </div>
      </div>
    </section>

    <section class="course-band" id="rules">
      <div class="section-head">
        <h2>Learning, attendance, exams</h2>
      </div>
      <div class="qa-official">
        {qa_html}
      </div>
      <article class="rules-panel" id="exam-rules">
        <h3>Exam Rules and Logistics</h3>
        <div class="exam-links">
          <a href="https://drive.google.com/drive/folders/1lBk-nkijAt-NmUNPKRCRrjcnFEYesslV" target="_blank" rel="noopener noreferrer">Past materials folder</a>
          <a href="https://drive.google.com/file/d/1BVAv_DWxnuDrXaWAa9oJNAEggA63F-IT/view" target="_blank" rel="noopener noreferrer">Instructor cheat sheet PDF</a>
        </div>
        <ol class="exam-list">
          {exam_html}
        </ol>
      </article>
    </section>

    <section class="course-band" id="materials">
      <div class="section-head section-head-with-tools">
        <div>
          <h2>Excel and PDF files</h2>
        </div>
      </div>
      <div class="material-tabs" aria-label="Material filters">
        <button type="button" class="is-active" data-filter="all">All</button>
        <button type="button" data-filter="reference">Reference</button>
        <button type="button" data-filter="econ221">ECON 221</button>
        <button type="button" data-filter="econ222">ECON 222</button>
      </div>
      <div class="material-list" id="material-list"></div>
    </section>
    """
    (out_dir / "index.html").write_text(page_shell("Course Information", body), encoding="utf-8")
