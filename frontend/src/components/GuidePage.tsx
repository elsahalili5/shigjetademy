import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/PageHeader'
import { useTitle } from '#/lib/use-title'

type GuideStep = {
  id: string
  heading: string
  body: ReactNode
}

/* Written to match the dashboard as it is: the menu names below are the ones people see. Update a step when its screen changes. */
const STEPS: GuideStep[] = [
  {
    id: 'account',
    heading: 'Create your account',
    body: (
      <>
        <p>
          Choose <Link to="/signup">Sign up</Link> and enter your first name, last name, work email and a password. Then set up your organization: its name, what kind of
          organization it is (school, kindergarten, academy, training centre or independent lecturer), its country and its currency.
        </p>
        <p>You become the organization’s owner. You can belong to more than one organization and switch between them from the dashboard.</p>
      </>
    ),
  },
  {
    id: 'organization',
    heading: 'Set up your organization',
    body: (
      <>
        <p>Start with the basics everything else depends on:</p>
        <ul>
          <li>
            <strong>Organization profile:</strong> your name, type, country, currency and contact details.
          </li>
          <li>
            <strong>Locations and departments:</strong> the places you teach in, their rooms, and how you are organised.
          </li>
          <li>
            <strong>Academic periods:</strong> your school year, its terms and its holidays, so timetables and reports know which weeks count.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'team',
    heading: 'Add your team',
    body: (
      <>
        <p>
          In <strong>Lecturers</strong>, add each lecturer’s profile and invite them by email so they can sign in. Administrators join through an invitation too, and you
          choose which parts of the dashboard each one manages, such as students, payments or tests.
        </p>
        <p>An invitation is a link sent by email. You can resend or revoke it until it is accepted.</p>
      </>
    ),
  },
  {
    id: 'courses',
    heading: 'Create courses and groups',
    body: (
      <>
        <p>
          In <strong>Courses</strong>, add what you teach. Then, in <strong>Groups</strong>, open a group for each class you run, with its lecturer, room and seat limit.
        </p>
        <p>Registers, materials, assignments, tests and grades all belong to a group, so this is the step the rest builds on.</p>
      </>
    ),
  },
  {
    id: 'students',
    heading: 'Add students and families',
    body: (
      <>
        <p>
          In <strong>Students &amp; enrolment</strong>, add each student and enrol them in their groups. Invite a student by email when they should sign in themselves;
          younger children can stay without a login.
        </p>
        <p>Link parents or guardians to their children. Each parent signs in to see their own children’s timetable, attendance, work, results and payments.</p>
      </>
    ),
  },
  {
    id: 'timetable',
    heading: 'Build the timetable',
    body: (
      <p>
        In <strong>Timetable</strong>, place each group into the week. Clashes between rooms and lecturers show as you plan, and every session gets its own register.
      </p>
    ),
  },
  {
    id: 'teaching',
    heading: 'Run the teaching day',
    body: (
      <ul>
        <li>
          <strong>Attendance:</strong> lecturers take the register for each session.
        </li>
        <li>
          <strong>Lessons:</strong> plan each session’s topic and note what was covered.
        </li>
        <li>
          <strong>Learning materials:</strong> share files, notes and links with a course or group.
        </li>
        <li>
          <strong>Assignments:</strong> set work with a due date, collect what students hand in, and mark it with feedback.
        </li>
        <li>
          <strong>Tests:</strong> record results for a paper test, or set an online test that students take in Shigjetademy within the times you choose.
        </li>
        <li>
          <strong>Grades</strong> fill in from marked assignments and tests, and <strong>Performance &amp; reports</strong> show progress per student and per group.
        </li>
        <li>
          <strong>Messages</strong> and announcements keep lecturers, students and families in touch.
        </li>
      </ul>
    ),
  },
  {
    id: 'payments',
    heading: 'Collect fees',
    body: (
      <p>
        In <strong>Payments &amp; invoicing</strong>, set the payment terms for each course: one payment, monthly, yearly or your own instalments. Enrolled students get their
        invoices, families pay online, and receipts are kept. <strong>Financial records</strong> brings payments, refunds and expenses together, with an export.
      </p>
    ),
  },
  {
    id: 'roles',
    heading: 'Who sees what',
    body: (
      <>
        <p>Everyone signs in to the same dashboard, but each person sees only what belongs to their role:</p>
        <ul>
          <li>
            <strong>Owner:</strong> everything in the organization, including its settings and its team.
          </li>
          <li>
            <strong>Administrator:</strong> the parts of the dashboard the owner gave them.
          </li>
          <li>
            <strong>Lecturer:</strong> the groups they teach, with their registers, work and results.
          </li>
          <li>
            <strong>Student:</strong> their own timetable, materials, assignments, tests, results and payments.
          </li>
          <li>
            <strong>Parent or guardian:</strong> the same, for each of their linked children.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'help',
    heading: 'Need a hand?',
    body: (
      <p>
        The <Link to="/resources">FAQ</Link> answers the common questions. For anything else, <Link to="/contact">contact us</Link> and we will help you set up.
      </p>
    ),
  },
]

/** A step-by-step guide to setting up Shigjetademy, laid out like the legal pages: a contents list that stays in view, then the steps */
export function GuidePage() {
  useTitle('Guide · Shigjetademy')
  return (
    <>
      <PageHeader
        id="guide-title"
        title={
          <>
            Set up Shigjetademy, <em>step by step.</em>
          </>
        }
        intro="From creating your account to collecting fees: what to set up, in the order that works best."
      />
      <section className="section shell grid grid-cols-[minmax(200px,3fr)_minmax(0,7fr)] items-start gap-[clamp(32px,6vw,96px)] pb-[clamp(96px,13vw,160px)] max-[860px]:grid-cols-1">
        {/* Contents list stays in view while reading */}
        <nav className="sticky top-[calc(var(--nav-h)+24px)] max-[860px]:static" aria-label="On this page">
          <ol className="border-l border-rule-strong">
            {STEPS.map((step, index) => (
              <li key={step.id}>
                <a href={`#${step.id}`} className="flex gap-2.5 py-[7px] pl-4 text-ink-2 no-underline hover:text-green-deep">
                  <span className="w-5 flex-none text-ink-3 tabular-nums">{index + 1}</span>
                  {step.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <ol className="max-w-[68ch] text-[1.178rem] text-ink-2 [&_a]:font-semibold [&_a]:text-green-deep [&_strong]:text-ink [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-[1.2em] [&_:is(p,ul)+:is(p,ul)]:mt-3">
          {STEPS.map((step, index) => (
            <li
              key={step.id}
              id={step.id}
              aria-labelledby={`${step.id}-h`}
              className="scroll-mt-[calc(var(--nav-h)+24px)] pb-9 [&+li]:border-t [&+li]:border-rule [&+li]:pt-9"
            >
              <h2 id={`${step.id}-h`} className="mb-3.5 flex items-baseline gap-3 text-[clamp(1.35rem,2vw,1.65rem)] font-[650] tracking-[-0.02em] text-ink">
                <span className="grid size-9 flex-none place-items-center self-center rounded-full bg-green-wash text-[1rem] text-green-deep tabular-nums" aria-hidden="true">
                  {index + 1}
                </span>
                {step.heading}
              </h2>
              {step.body}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
