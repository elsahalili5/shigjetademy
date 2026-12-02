import type { ReactNode } from 'react'
import { LearningChildContext } from './learning-child'

interface LearningChildProviderProps {
  studentId: string
  children: ReactNode
}

/** Inside it, the student learning views (assignments, tests, materials) read and hand in as this linked child, for a guardian */
export function LearningChildProvider({ studentId, children }: LearningChildProviderProps) {
  return <LearningChildContext.Provider value={studentId}>{children}</LearningChildContext.Provider>
}
