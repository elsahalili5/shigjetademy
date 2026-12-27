// A demo school with one login per role and a term of activity, so a reviewer can sign in as each role and see a full dashboard.
// Dates are worked out from today, so the demo always looks current. It runs once: when the demo owner exists it does nothing.
import bcrypt from 'bcrypt'
import type { AttendanceStatus, MemberRole, Permission, Weekday } from '../src/generated/prisma/enums.ts'
import { DEMO_EMAIL_DOMAIN } from '@shigjetademy/shared/auth'
import { todayIn } from '@shigjetademy/shared/calendar-day'
import { splitPayment } from '@shigjetademy/shared/money'
import { addDays, toDate, toTime } from '../src/lib/calendar-day.ts'
import { prisma } from '../src/lib/prisma.ts'
import { issueInvoicesForEnrolment } from '../src/modules/payments/invoice-issuing.ts'
import { syncAllStudentAccess } from '../src/modules/payments/student-access.service.ts'

const BCRYPT_ROUNDS = 10
const TIME_ZONE = 'Europe/Belgrade'
const CURRENCY = 'EUR'
const DEMO_DOMAIN = DEMO_EMAIL_DOMAIN
const MS_PER_DAY = 24 * 60 * 60 * 1000
const MS_PER_HOUR = 60 * 60 * 1000

export const DEMO_ACCOUNTS = {
  owner: { email: `owner@${DEMO_DOMAIN}`, first_name: 'Besa', last_name: 'Kelmendi' },
  admin: { email: `admin@${DEMO_DOMAIN}`, first_name: 'Gent', last_name: 'Morina' },
  lecturer: { email: `lecturer@${DEMO_DOMAIN}`, first_name: 'Arben', last_name: 'Hoxha' },
  student: { email: `student@${DEMO_DOMAIN}`, first_name: 'Alba', last_name: 'Krasniqi' },
  guardian: { email: `parent@${DEMO_DOMAIN}`, first_name: 'Drita', last_name: 'Krasniqi' },
} as const

const ADMIN_PERMISSIONS: Permission[] = [
  'MANAGE_STUDENTS',
  'MANAGE_LECTURERS',
  'MANAGE_GUARDIANS',
  'MANAGE_COURSES',
  'MANAGE_SCHEDULES',
  'MANAGE_ATTENDANCE',
  'MANAGE_GRADES',
  'MANAGE_MATERIALS',
  'MANAGE_TESTS',
  'VIEW_PERFORMANCE',
  'VIEW_REPORTS',
  'MANAGE_ACADEMIC_PERIODS',
  'MANAGE_PAYMENTS',
]

/** Everyone else on the roll, after the demo student */
const CLASSMATES = [
  ['Ardit', 'Berisha'],
  ['Blerta', 'Gashi'],
  ['Dren', 'Hoxha'],
  ['Era', 'Shala'],
  ['Fjolla', 'Morina'],
  ['Granit', 'Kelmendi'],
  ['Liridona', 'Bytyqi'],
  ['Valon', 'Rexhepi'],
  ['Mimoza', 'Ahmeti'],
  ['Leart', 'Dervishi'],
  ['Rina', 'Syla'],
] as const

const WEEKDAY_OF_INDEX: Weekday[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

/** The same "random" number from 0 to range - 1 on every run, so the demo is stable */
const spread = ({ seed, range }: { seed: number; range: number }) => (Math.imul(seed + 1, 2654435761) >>> 0) % range

const daysAgo = ({ days, hour = 10 }: { days: number; hour?: number }) => {
  const at = new Date(Date.now() - days * MS_PER_DAY)
  at.setUTCHours(hour, 0, 0, 0)
  return at
}

const weekdayOf = (day: string) => WEEKDAY_OF_INDEX[toDate(day).getUTCDay()]

type Meeting = { weekday: Weekday; start: string; end: string }

/** Every lesson day of a weekly schedule from one day to another, both included */
const sessionDays = ({ from, to, meetings }: { from: string; to: string; meetings: Meeting[] }) => {
  const sessions: { day: string; meeting: Meeting }[] = []
  for (let day = from; day <= to; day = addDays({ day, days: 1 })) {
    for (const meeting of meetings) if (meeting.weekday === weekdayOf(day)) sessions.push({ day, meeting })
  }
  return sessions
}

/** Mostly present, now and then late or away */
const attendanceOf = (seed: number): AttendanceStatus => {
  const roll = spread({ seed, range: 20 })
  if (roll === 0) return 'ABSENT'
  if (roll === 1) return 'TARDY'
  return 'PRESENT'
}

/** The school year holding today: September to June */
const getAcademicYear = (today: string) => {
  const [year, month] = today.split('-').map(Number)
  const startYear = month >= 9 ? year : year - 1
  return {
    name: `${startYear}–${String(startYear + 1).slice(2)}`,
    start: `${startYear}-09-01`,
    end: `${startYear + 1}-06-30`,
    terms: [
      { name: 'Autumn', start: `${startYear}-09-14`, end: `${startYear}-12-23` },
      { name: 'Spring', start: `${startYear + 1}-01-11`, end: `${startYear + 1}-04-02` },
      { name: 'Summer', start: `${startYear + 1}-04-19`, end: `${startYear + 1}-06-25` },
    ],
    holidays: [
      { name: 'Winter break', start: `${startYear}-12-24`, end: `${startYear + 1}-01-08` },
      { name: 'Spring break', start: `${startYear + 1}-04-03`, end: `${startYear + 1}-04-16` },
    ],
  }
}

const createUser = async ({ email, first_name, last_name, passwordHash }: { email: string; first_name: string; last_name: string; passwordHash: string }) =>
  prisma.user.create({ data: { email, first_name, last_name, password_hash: passwordHash, status: 'ACTIVE', email_confirmed: true, is_demo: true } })

const addMember = ({ organizationId, userId, role, permissions = [] }: { organizationId: string; userId: string; role: MemberRole; permissions?: Permission[] }) =>
  prisma.membership.create({ data: { organization_id: organizationId, user_id: userId, role, permissions } })

/** A smaller client, so the platform admin's lists have more than one school */
const seedSmallClient = async ({ name, type, sector, owner, studentCount, passwordHash }: { name: string; type: 'KINDERGARTEN' | 'TRAINING_CENTRE'; sector: 'PUBLIC' | 'PRIVATE'; owner: { email: string; first_name: string; last_name: string }; studentCount: number; passwordHash: string }) => {
  const user = await createUser({ ...owner, passwordHash })
  const organization = await prisma.organization.create({
    data: { name, type, sector, country: 'XK', currency: CURRENCY, trial_ends_at: new Date(Date.now() + 10 * MS_PER_DAY), settings: { create: { time_zone: TIME_ZONE } } },
  })
  await addMember({ organizationId: organization.id, userId: user.id, role: 'OWNER' })
  await prisma.student.createMany({
    data: Array.from({ length: studentCount }, (_, index) => {
      const [first, last] = CLASSMATES[index % CLASSMATES.length]
      return { organization_id: organization.id, first_name: first, last_name: last, student_number: `STU-${String(index + 1).padStart(4, '0')}` }
    }),
  })
}

export const seedDemo = async ({ password }: { password: string }) => {
  if (await prisma.user.findUnique({ where: { email: DEMO_ACCOUNTS.owner.email } })) {
    console.log('Demo school already there; run `npm run db:reset -w backend` to seed it again')
    return
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const today = todayIn(TIME_ZONE)
  const yesterday = addDays({ day: today, days: -1 })
  const year = getAcademicYear(today)
  const autumn = year.terms[0]

  // ── People and the school ──────────────────────────────
  const users = {
    owner: await createUser({ ...DEMO_ACCOUNTS.owner, passwordHash }),
    admin: await createUser({ ...DEMO_ACCOUNTS.admin, passwordHash }),
    lecturer: await createUser({ ...DEMO_ACCOUNTS.lecturer, passwordHash }),
    student: await createUser({ ...DEMO_ACCOUNTS.student, passwordHash }),
    guardian: await createUser({ ...DEMO_ACCOUNTS.guardian, passwordHash }),
  }

  const organization = await prisma.organization.create({
    data: {
      name: 'Prishtina Language Academy',
      type: 'ACADEMY',
      country: 'XK',
      currency: CURRENCY,
      size: '11-50',
      email: `hello@${DEMO_DOMAIN}`,
      phone: '+383 44 123 456',
      website: 'https://shigjetademy.com',
      settings: { create: { time_zone: TIME_ZONE } },
    },
  })
  const organizationId = organization.id

  const members = {
    owner: await addMember({ organizationId, userId: users.owner.id, role: 'OWNER' }),
    admin: await addMember({ organizationId, userId: users.admin.id, role: 'ADMIN', permissions: ADMIN_PERMISSIONS }),
    lecturer: await addMember({ organizationId, userId: users.lecturer.id, role: 'LECTURER' }),
    student: await addMember({ organizationId, userId: users.student.id, role: 'STUDENT' }),
    guardian: await addMember({ organizationId, userId: users.guardian.id, role: 'GUARDIAN' }),
  }

  const location = await prisma.location.create({ data: { organization_id: organizationId, name: 'Main campus', address: 'Rruga Garibaldi 12', city: 'Prishtina', phone: '+383 44 123 456', is_main: true } })
  const branch = await prisma.location.create({ data: { organization_id: organizationId, name: 'Dardania branch', address: 'Rruga Dardania 4', city: 'Prishtina' } })
  const rooms = {
    r101: await prisma.room.create({ data: { location_id: location.id, name: 'Room 101', capacity: 16 } }),
    r102: await prisma.room.create({ data: { location_id: location.id, name: 'Room 102', capacity: 16 } }),
    lab: await prisma.room.create({ data: { location_id: branch.id, name: 'Lab 1', capacity: 12 } }),
  }
  const departments = {
    languages: await prisma.department.create({ data: { organization_id: organizationId, location_id: location.id, name: 'Languages', description: 'English and German courses' } }),
    stem: await prisma.department.create({ data: { organization_id: organizationId, location_id: branch.id, name: 'STEM', description: 'Mathematics and sciences' } }),
  }

  const academicYear = await prisma.academicYear.create({
    data: {
      organization_id: organizationId,
      name: year.name,
      start_date: toDate(year.start),
      end_date: toDate(year.end),
      is_current: true,
      terms: { create: year.terms.map((term) => ({ name: term.name, start_date: toDate(term.start), end_date: toDate(term.end) })) },
      holidays: { create: year.holidays.map((holiday) => ({ name: holiday.name, start_date: toDate(holiday.start), end_date: toDate(holiday.end) })) },
    },
  })

  const lecturers = {
    arben: await prisma.lecturer.create({
      data: {
        organization_id: organizationId,
        first_name: DEMO_ACCOUNTS.lecturer.first_name,
        last_name: DEMO_ACCOUNTS.lecturer.last_name,
        email: DEMO_ACCOUNTS.lecturer.email,
        subjects: ['English'],
        employment_type: 'FULL_TIME',
        started_on: toDate(addDays({ day: year.start, days: -365 })),
        department_id: departments.languages.id,
        user_id: users.lecturer.id,
        locations: { create: [{ location_id: location.id }] },
      },
    }),
    teuta: await prisma.lecturer.create({
      data: { organization_id: organizationId, first_name: 'Teuta', last_name: 'Berisha', subjects: ['Mathematics'], employment_type: 'PART_TIME', department_id: departments.stem.id, locations: { create: [{ location_id: branch.id }] } },
    }),
    driton: await prisma.lecturer.create({
      data: { organization_id: organizationId, first_name: 'Driton', last_name: 'Shala', subjects: ['English', 'German'], employment_type: 'CONTRACT', department_id: departments.languages.id, locations: { create: [{ location_id: location.id }] } },
    }),
  }

  const students = [
    await prisma.student.create({
      data: { organization_id: organizationId, first_name: DEMO_ACCOUNTS.student.first_name, last_name: DEMO_ACCOUNTS.student.last_name, student_number: 'STU-0001', date_of_birth: toDate('2009-03-14'), enrolled_on: toDate(autumn.start), user_id: users.student.id },
    }),
  ]
  for (const [index, [first, last]] of CLASSMATES.entries()) {
    students.push(await prisma.student.create({ data: { organization_id: organizationId, first_name: first, last_name: last, student_number: `STU-${String(index + 2).padStart(4, '0')}`, enrolled_on: toDate(autumn.start) } }))
  }
  const alba = students[0]

  const guardian = await prisma.guardian.create({
    data: { organization_id: organizationId, first_name: DEMO_ACCOUNTS.guardian.first_name, last_name: DEMO_ACCOUNTS.guardian.last_name, email: DEMO_ACCOUNTS.guardian.email, phone: '+383 45 987 654', user_id: users.guardian.id },
  })
  await prisma.studentGuardian.create({ data: { student_id: alba.id, guardian_id: guardian.id, relationship: 'MOTHER' } })

  // ── Courses, prices and groups ─────────────────────────
  const english = await prisma.course.create({ data: { organization_id: organizationId, name: 'English B2', code: 'ENG-B2', level: 'B2', department_id: departments.languages.id, description: 'Upper-intermediate English: grammar, writing and speaking.' } })
  const maths = await prisma.course.create({ data: { organization_id: organizationId, name: 'Mathematics Grade 10', code: 'MAT-10', level: 'Grade 10', department_id: departments.stem.id, description: 'Algebra, fractions and functions.' } })
  await prisma.coursePaymentPlan.create({ data: { course_id: english.id, version: 1, payment_type: 'MONTHLY', amount_minor: 4500, currency: CURRENCY } })
  await prisma.coursePaymentPlan.create({ data: { course_id: maths.id, version: 1, payment_type: 'ONE_TIME', amount_minor: 12000, currency: CURRENCY } })

  const groupPlans = [
    {
      key: 'englishA' as const,
      course: english,
      name: 'Group A',
      room: rooms.r101,
      lecturer: lecturers.arben,
      markedBy: users.lecturer.id,
      meetings: [
        { weekday: 'MONDAY', start: '17:00', end: '18:30' },
        { weekday: 'WEDNESDAY', start: '17:00', end: '18:30' },
      ] satisfies Meeting[],
      students: [0, 1, 2, 3, 4, 5],
    },
    {
      key: 'englishB' as const,
      course: english,
      name: 'Group B',
      room: rooms.r102,
      lecturer: lecturers.arben,
      markedBy: users.lecturer.id,
      meetings: [
        { weekday: 'TUESDAY', start: '18:00', end: '19:30' },
        { weekday: 'THURSDAY', start: '18:00', end: '19:30' },
      ] satisfies Meeting[],
      students: [6, 7, 8, 9, 10, 11],
    },
    {
      key: 'maths' as const,
      course: maths,
      name: 'Group 1',
      room: rooms.lab,
      lecturer: lecturers.teuta,
      markedBy: users.owner.id,
      meetings: [
        { weekday: 'TUESDAY', start: '16:00', end: '17:30' },
        { weekday: 'FRIDAY', start: '16:00', end: '17:30' },
      ] satisfies Meeting[],
      students: [0, 2, 4, 6, 8],
    },
  ]

  const groups = {} as Record<(typeof groupPlans)[number]['key'], { id: string; studentIds: string[] }>
  for (const plan of groupPlans) {
    const group = await prisma.group.create({
      data: {
        organization_id: organizationId,
        course_id: plan.course.id,
        name: plan.name,
        academic_year_id: academicYear.id,
        room_id: plan.room.id,
        capacity: 14,
        meetings: { create: plan.meetings.map((meeting) => ({ weekday: meeting.weekday, start_time: toTime(meeting.start), end_time: toTime(meeting.end) })) },
        lecturer_assignments: { create: [{ lecturer_id: plan.lecturer.id, start_date: toDate(autumn.start) }] },
      },
    })
    const studentIds = plan.students.map((index) => students[index].id)
    groups[plan.key] = { id: group.id, studentIds }

    for (const studentId of studentIds) {
      const enrolment = await prisma.groupEnrolment.create({ data: { group_id: group.id, student_id: studentId, enrolled_on: toDate(autumn.start) } })
      await prisma.$transaction((tx) => issueInvoicesForEnrolment({ tx, enrolmentId: enrolment.id, today }))
    }

    // Registers for every lesson so far, except Group B's last two, so the lecturer has registers still to take
    const past = sessionDays({ from: autumn.start, to: yesterday < autumn.end ? yesterday : autumn.end, meetings: plan.meetings })
    const marked = plan.key === 'englishB' ? past.slice(0, -2) : past
    await prisma.attendanceRecord.createMany({
      data: marked.flatMap(({ day, meeting }, sessionIndex) =>
        studentIds.map((studentId, studentIndex) => ({
          group_id: group.id,
          student_id: studentId,
          date: toDate(day),
          start_time: toTime(meeting.start),
          status: attendanceOf(sessionIndex * 31 + studentIndex * 7 + plan.students.length),
          marked_by_id: plan.markedBy,
        })),
      ),
    })

    // Lesson plans for the last few lessons and the next two
    const upcoming = sessionDays({ from: today, to: addDays({ day: today, days: 10 }), meetings: plan.meetings }).slice(0, 2)
    const topics = plan.course === english ? ['Conditionals', 'Reported speech', 'Essay structure', 'Phrasal verbs', 'Listening practice', 'Mock speaking exam'] : ['Fractions', 'Linear equations', 'Functions', 'Percentages', 'Revision', 'Word problems']
    const planned = [...past.slice(-4), ...upcoming]
    await prisma.lessonPlan.createMany({
      data: planned.map(({ day, meeting }, index) => ({
        group_id: group.id,
        date: toDate(day),
        start_time: toTime(meeting.start),
        topic: topics[index % topics.length],
        covered: day < today ? `Covered ${topics[index % topics.length].toLowerCase()} with exercises from the workbook.` : null,
        updated_by_id: plan.markedBy,
      })),
    })
  }

  // Driton covered Group A for one lesson last month
  const coverDay = sessionDays({ from: addDays({ day: today, days: -35 }), to: addDays({ day: today, days: -21 }), meetings: groupPlans[0].meetings })[0]
  if (coverDay) await prisma.groupSubstitution.create({ data: { group_id: groups.englishA.id, lecturer_id: lecturers.driton.id, start_date: toDate(coverDay.day), end_date: toDate(coverDay.day), note: 'Arben at a teacher training day' } })

  // ── Assignments ────────────────────────────────────────
  const essay = await prisma.assignment.create({
    data: {
      organization_id: organizationId,
      group_id: groups.englishA.id,
      author_membership_id: members.lecturer.id,
      title: 'Essay: the city I live in',
      instructions: 'Write 250–300 words about your city: what you like, what you would change and why. Use at least three conditionals.',
      due_at: daysAgo({ days: 12, hour: 21 }),
      max_points: 20,
    },
  })
  await prisma.assignmentSubmission.createMany({
    data: groups.englishA.studentIds.slice(0, 5).map((studentId, index) => ({
      organization_id: organizationId,
      assignment_id: essay.id,
      student_id: studentId,
      text: 'Prishtina is a young and busy city. If I could change one thing, I would add more parks…',
      submitted_at: daysAgo({ days: 13 + (index % 2), hour: 18 }),
      points: 12 + spread({ seed: index, range: 8 }),
      feedback: index === 0 ? 'Clear structure and good use of conditionals. Watch your articles.' : 'Good work. Check your spelling.',
      marked_at: daysAgo({ days: 10 - (index % 3) }),
      marked_by_membership_id: members.lecturer.id,
    })),
  })
  const readingLog = await prisma.assignment.create({
    data: {
      organization_id: organizationId,
      group_id: groups.englishA.id,
      author_membership_id: members.lecturer.id,
      title: 'Reading log: chapter 6',
      instructions: 'Read chapter 6 of the reader and write five sentences about what happened.',
      due_at: new Date(Date.now() + 5 * MS_PER_DAY),
      max_points: null,
    },
  })
  await prisma.assignmentSubmission.create({ data: { organization_id: organizationId, assignment_id: readingLog.id, student_id: groups.englishA.studentIds[2], text: 'Chapter 6 is where Tom finally finds the letter…', submitted_at: daysAgo({ days: 1, hour: 19 }) } })
  const worksheet = await prisma.assignment.create({
    data: {
      organization_id: organizationId,
      group_id: groups.maths.id,
      author_membership_id: members.owner.id,
      title: 'Fractions worksheet',
      instructions: 'Exercises 1 to 12 on page 48.',
      due_at: daysAgo({ days: 20, hour: 21 }),
      max_points: 12,
    },
  })
  await prisma.assignmentSubmission.createMany({
    data: groups.maths.studentIds.map((studentId, index) => ({
      organization_id: organizationId,
      assignment_id: worksheet.id,
      student_id: studentId,
      text: 'Answers attached in class.',
      submitted_at: daysAgo({ days: 21, hour: 17 }),
      points: 7 + spread({ seed: index + 40, range: 6 }),
      marked_at: daysAgo({ days: 18 }),
      marked_by_membership_id: members.owner.id,
    })),
  })

  // ── Tests ──────────────────────────────────────────────
  const recordPaperTest = async ({ groupKey, title, daysBack, maxPoints, author }: { groupKey: keyof typeof groups; title: string; daysBack: number; maxPoints: number; author: string }) => {
    const test = await prisma.test.create({ data: { organization_id: organizationId, group_id: groups[groupKey].id, author_membership_id: author, title, held_at: daysAgo({ days: daysBack }), max_points: maxPoints } })
    await prisma.testResult.createMany({
      data: groups[groupKey].studentIds.map((studentId, index) => {
        const isAbsent = index === groups[groupKey].studentIds.length - 1
        return {
          organization_id: organizationId,
          test_id: test.id,
          student_id: studentId,
          is_absent: isAbsent,
          points: isAbsent ? null : Math.round(maxPoints * (0.45 + spread({ seed: index + daysBack, range: 50 }) / 100)),
          recorded_at: daysAgo({ days: daysBack - 2 }),
          recorded_by_membership_id: author,
        }
      }),
    })
  }
  await recordPaperTest({ groupKey: 'englishA', title: 'Unit 3 vocabulary', daysBack: 24, maxPoints: 30, author: members.lecturer.id })
  await recordPaperTest({ groupKey: 'englishB', title: 'Unit 3 vocabulary', daysBack: 23, maxPoints: 30, author: members.lecturer.id })
  await recordPaperTest({ groupKey: 'maths', title: 'Fractions test', daysBack: 10, maxPoints: 40, author: members.owner.id })

  // A released online test, with every attempt marked
  const quiz = await prisma.test.create({
    data: {
      organization_id: organizationId,
      group_id: groups.englishA.id,
      author_membership_id: members.lecturer.id,
      title: 'Grammar quiz: conditionals',
      description: 'Four quick questions and one short answer.',
      format: 'ONLINE',
      held_at: daysAgo({ days: 16, hour: 8 }),
      closes_at: daysAgo({ days: 9, hour: 20 }),
      time_limit_minutes: 20,
      max_points: 10,
      released_at: daysAgo({ days: 7 }),
    },
  })
  const quizQuestions = [
    { kind: 'SINGLE_CHOICE' as const, prompt: 'If it ___ tomorrow, we will stay at home.', points: 2, options: [['rains', true], ['will rain', false], ['rained', false]] as const },
    { kind: 'SINGLE_CHOICE' as const, prompt: 'If I ___ you, I would study more.', points: 2, options: [['am', false], ['were', true], ['will be', false]] as const },
    { kind: 'MULTIPLE_CHOICE' as const, prompt: 'Which sentences are second conditionals?', points: 2, options: [['If I had time, I would travel.', true], ['If you heat ice, it melts.', false], ['She would call if she knew.', true]] as const },
    { kind: 'WRITTEN' as const, prompt: 'Write one third-conditional sentence about last weekend.', points: 4, options: [] as const },
  ]
  const storedQuestions = []
  for (const [position, question] of quizQuestions.entries()) {
    storedQuestions.push(
      await prisma.testQuestion.create({
        data: { test_id: quiz.id, position, kind: question.kind, prompt: question.prompt, points: question.points, options: { create: question.options.map(([label, isCorrect], index) => ({ position: index, label, is_correct: isCorrect })) } },
        include: { options: true },
      }),
    )
  }
  for (const [studentIndex, studentId] of groups.englishA.studentIds.entries()) {
    // The last student missed it, so the sheet shows an absence
    const isAbsent = studentIndex === groups.englishA.studentIds.length - 1
    if (isAbsent) {
      await prisma.testResult.create({ data: { organization_id: organizationId, test_id: quiz.id, student_id: studentId, is_absent: true, points: null, recorded_at: quiz.released_at ?? new Date(), recorded_by_membership_id: members.lecturer.id } })
      continue
    }
    const startedAt = daysAgo({ days: 14, hour: 9 + studentIndex })
    const answers = storedQuestions.map((question, questionIndex) => {
      if (question.kind === 'WRITTEN') {
        return { question_id: question.id, selected_option_ids: [], text: 'If I had finished my homework, I would have gone to the cinema.', awarded_points: 2 + spread({ seed: studentIndex, range: 3 }), feedback: 'Good tense use.' }
      }
      const isRight = spread({ seed: studentIndex * 5 + questionIndex, range: 4 }) !== 0
      const chosen = isRight ? question.options.filter((option) => option.is_correct) : question.options.filter((option) => !option.is_correct).slice(0, 1)
      return { question_id: question.id, selected_option_ids: chosen.map((option) => option.id), text: null, awarded_points: isRight ? question.points : 0, feedback: null }
    })
    await prisma.testAttempt.create({ data: { test_id: quiz.id, student_id: studentId, started_at: startedAt, submitted_at: new Date(startedAt.getTime() + 14 * 60 * 1000), answers: { create: answers } } })
    await prisma.testResult.create({
      data: {
        organization_id: organizationId,
        test_id: quiz.id,
        student_id: studentId,
        points: answers.reduce((sum, answer) => sum + answer.awarded_points, 0),
        recorded_at: quiz.released_at ?? new Date(),
        recorded_by_membership_id: members.lecturer.id,
      },
    })
  }

  // An online test open now, which the demo student can take
  await prisma.test.create({
    data: {
      organization_id: organizationId,
      group_id: groups.englishA.id,
      author_membership_id: members.lecturer.id,
      title: 'Unit 4 check: reported speech',
      description: 'Three questions. You have 15 minutes once you start.',
      format: 'ONLINE',
      held_at: new Date(Date.now() - MS_PER_HOUR),
      closes_at: new Date(Date.now() + 7 * MS_PER_DAY),
      time_limit_minutes: 15,
      max_points: 6,
      questions: {
        create: [
          { position: 0, kind: 'SINGLE_CHOICE', prompt: '"I am tired," she said. → She said she ___ tired.', points: 2, options: { create: [{ position: 0, label: 'is' }, { position: 1, label: 'was', is_correct: true }, { position: 2, label: 'has been' }] } },
          { position: 1, kind: 'MULTIPLE_CHOICE', prompt: 'Which verbs often introduce reported speech?', points: 2, options: { create: [{ position: 0, label: 'said', is_correct: true }, { position: 1, label: 'told', is_correct: true }, { position: 2, label: 'ran' }] } },
          { position: 2, kind: 'WRITTEN', prompt: 'Report this: "We will visit Prizren next week," they said.', points: 2 },
        ],
      },
    },
  })

  // ── Materials, announcements, discussions, messages ───
  await prisma.material.createMany({
    data: [
      { organization_id: organizationId, space_kind: 'COURSE', course_id: english.id, author_membership_id: members.lecturer.id, kind: 'LINK', title: 'BBC Learning English', description: 'Grammar and listening practice.', section: 'Extra practice', url: 'https://www.bbc.co.uk/learningenglish' },
      { organization_id: organizationId, space_kind: 'GROUP', group_id: groups.englishA.id, author_membership_id: members.lecturer.id, kind: 'NOTE', title: 'Conditionals cheat sheet', section: 'Week 14', body: 'Zero: if + present, present.\nFirst: if + present, will + verb.\nSecond: if + past, would + verb.\nThird: if + past perfect, would have + past participle.' },
      { organization_id: organizationId, space_kind: 'GROUP', group_id: groups.englishA.id, author_membership_id: members.lecturer.id, kind: 'LINK', title: 'Essay planning template', section: 'Week 13', url: 'https://www.bbc.co.uk/bitesize' },
      { organization_id: organizationId, space_kind: 'COURSE', course_id: maths.id, author_membership_id: members.owner.id, kind: 'LINK', title: 'Khan Academy: fractions', section: 'Fractions', url: 'https://www.khanacademy.org/math/arithmetic/fraction-arithmetic' },
    ],
  })

  await prisma.announcement.createMany({
    data: [
      {
        organization_id: organizationId,
        author_membership_id: members.owner.id,
        title: `${year.holidays[0].name} dates`,
        body: `The academy is closed from ${year.holidays[0].start} to ${year.holidays[0].end}. Lessons start again on ${year.terms[1].start}.`,
        audience_kind: 'SCHOOL',
        status: 'PUBLISHED',
        publish_at: daysAgo({ days: 3 }),
        notified_at: daysAgo({ days: 3 }),
      },
      {
        organization_id: organizationId,
        author_membership_id: members.admin.id,
        title: 'Parents’ evening',
        body: 'Meet the lecturers on Thursday at 18:00 in the main campus hall. No booking needed.',
        audience_kind: 'ROLE',
        audience_role: 'GUARDIAN',
        status: 'PUBLISHED',
        publish_at: daysAgo({ days: 6 }),
        notified_at: daysAgo({ days: 6 }),
      },
      {
        organization_id: organizationId,
        author_membership_id: members.lecturer.id,
        title: 'Bring your reader on Monday',
        body: 'We start chapter 7 together, so please bring the reader.',
        audience_kind: 'GROUP',
        group_id: groups.englishA.id,
        status: 'PUBLISHED',
        publish_at: daysAgo({ days: 1 }),
        notified_at: daysAgo({ days: 1 }),
      },
    ],
  })

  const topic = await prisma.discussionTopic.create({
    data: {
      organization_id: organizationId,
      space_kind: 'GROUP',
      group_id: groups.englishA.id,
      author_membership_id: members.lecturer.id,
      title: 'Questions about the essay',
      body: 'Ask anything about the essay here, so everyone sees the answer.',
      is_pinned: true,
      created_at: daysAgo({ days: 20 }),
      last_activity_at: daysAgo({ days: 18 }),
    },
  })
  await prisma.discussionReply.createMany({
    data: [
      { topic_id: topic.id, organization_id: organizationId, author_membership_id: members.student.id, body: 'Can we use examples from our own neighbourhood?', created_at: daysAgo({ days: 19 }) },
      { topic_id: topic.id, organization_id: organizationId, author_membership_id: members.lecturer.id, body: 'Yes, please do. Real examples make it better.', created_at: daysAgo({ days: 18 }) },
    ],
  })

  const conversation = await prisma.conversation.create({
    data: {
      organization_id: organizationId,
      pair_key: [members.lecturer.id, members.student.id].sort().join(':'),
      last_message_at: daysAgo({ days: 2, hour: 16 }),
      participants: { create: [{ membership_id: members.lecturer.id, last_read_at: daysAgo({ days: 2, hour: 16 }) }, { membership_id: members.student.id, last_read_at: daysAgo({ days: 2, hour: 15 }) }] },
    },
  })
  await prisma.message.createMany({
    data: [
      { conversation_id: conversation.id, sender_membership_id: members.student.id, body: 'Hi, I missed Wednesday. Is there homework?', created_at: daysAgo({ days: 2, hour: 15 }) },
      { conversation_id: conversation.id, sender_membership_id: members.lecturer.id, body: 'Hi Alba, just the reading log for chapter 6. It’s on the Assignments page.', created_at: daysAgo({ days: 2, hour: 16 }) },
    ],
  })

  await prisma.studentParentNote.createMany({
    data: [
      { organization_id: organizationId, student_id: alba.id, lecturer_id: lecturers.arben.id, body: 'Alba is doing well and speaks up more in class. Her writing would improve with 15 minutes of reading a day.', created_at: daysAgo({ days: 15 }) },
      { organization_id: organizationId, student_id: alba.id, lecturer_id: lecturers.arben.id, body: 'Great result on the conditionals quiz this week.', created_at: daysAgo({ days: 6 }) },
    ],
  })

  // ── Payments and costs ─────────────────────────────────
  // Invoices due more than a week ago are paid, except the demo student's newest, which the parent can pay, and Dren's first and newest: his first is
  // long past the grace period, so his access is suspended and staff see him on the Overdue tab
  const invoices = await prisma.invoice.findMany({ where: { organization_id: organizationId }, orderBy: { due_date: 'asc' } })
  const paidBefore = toDate(addDays({ day: today, days: -7 }))
  const invoicesOf = (studentId: string) => invoices.filter((invoice) => invoice.student_id === studentId)
  const leftOpen = new Set([invoicesOf(students[3].id).at(0)?.id, invoicesOf(students[3].id).at(-1)?.id, invoicesOf(alba.id).at(-1)?.id])
  for (const invoice of invoices) {
    if (invoice.due_date >= paidBefore || leftOpen.has(invoice.id)) continue
    const paidAt = new Date(invoice.due_date.getTime() - 2 * MS_PER_DAY)
    const isAlba = invoice.student_id === alba.id
    const payment = await prisma.payment.create({
      data: {
        organization_id: organizationId,
        invoice_id: invoice.id,
        student_id: invoice.student_id,
        payer_user_id: isAlba ? users.guardian.id : null,
        guardian_id: isAlba ? guardian.id : null,
        provider: 'SIMULATED',
        provider_checkout_id: `seed_cs_${invoice.id}`,
        provider_payment_id: `seed_pi_${invoice.id}`,
        status: 'SUCCEEDED',
        amount_minor: invoice.amount_minor,
        currency: invoice.currency,
        paid_at: paidAt,
        created_at: paidAt,
      },
    })
    await prisma.invoice.update({ where: { id: invoice.id }, data: { status: 'PAID', paid_at: paidAt } })
    const { feeMinor, netMinor } = splitPayment({ grossMinor: invoice.amount_minor, feeRateBps: organization.fee_rate_bps })
    await prisma.ledgerEntry.create({
      data: { organization_id: organizationId, payment_id: payment.id, invoice_id: invoice.id, kind: 'PAYMENT', gross_minor: invoice.amount_minor, fee_minor: feeMinor, net_minor: netMinor, fee_rate_bps: organization.fee_rate_bps, currency: invoice.currency, created_at: paidAt },
    })
  }

  await syncAllStudentAccess()

  await prisma.expense.createMany({
    data: [0, 1, 2, 3].flatMap((monthsBack) => {
      const incurred = toDate(addDays({ day: today, days: -30 * monthsBack - 5 }))
      return [
        { organization_id: organizationId, incurred_on: incurred, category: 'RENT' as const, description: 'Main campus rent', supplier: 'Garibaldi Properties', amount_minor: 120000, currency: CURRENCY, created_by_user_id: users.owner.id },
        { organization_id: organizationId, incurred_on: incurred, category: 'SALARIES' as const, description: 'Part-time lecturers', supplier: '', amount_minor: 180000, currency: CURRENCY, created_by_user_id: users.owner.id },
      ]
    }),
  })
  await prisma.expense.create({ data: { organization_id: organizationId, incurred_on: toDate(addDays({ day: today, days: -40 })), category: 'SUPPLIES', description: 'Readers for English B2', supplier: 'Dukagjini Bookstore', amount_minor: 36000, currency: CURRENCY, created_by_user_id: users.admin.id } })

  // ── Other clients for the platform admin ───────────────
  await seedSmallClient({ name: 'Little Stars Public Kindergarten', type: 'KINDERGARTEN', sector: 'PUBLIC', owner: { email: `kindergarten@${DEMO_DOMAIN}`, first_name: 'Vlora', last_name: 'Ahmeti' }, studentCount: 9, passwordHash })
  await seedSmallClient({ name: 'Kosova Code Training Centre', type: 'TRAINING_CENTRE', sector: 'PRIVATE', owner: { email: `training@${DEMO_DOMAIN}`, first_name: 'Ilir', last_name: 'Rexhepi' }, studentCount: 5, passwordHash })

  console.log('Demo school ready. Sign in with any of these, password from SEED_DEMO_PASSWORD:')
  for (const [role, account] of Object.entries(DEMO_ACCOUNTS)) console.log(`  ${role.padEnd(9)} ${account.email}`)
}
