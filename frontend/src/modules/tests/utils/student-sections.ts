import type { StudentTest } from '@shigjetademy/shared/tests'

type SplitStudentTestsParams = {
  /** Soonest first, as the server lists them */
  tests: StudentTest[]
  now: Date
}

/** A paper test is past once held, an online one once it closes */
const getEndsAt = (test: StudentTest) => new Date(test.closes_at ?? test.held_at)

/** Upcoming (not held or still open) soonest first, and Past latest first */
export const splitStudentTests = ({ tests, now }: SplitStudentTestsParams) => ({
  upcoming: tests.filter((test) => getEndsAt(test) > now),
  past: tests.filter((test) => getEndsAt(test) <= now).reverse(),
})
