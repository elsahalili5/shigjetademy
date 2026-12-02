import { createContext, useContext } from 'react'

export const LearningChildContext = createContext<string | null>(null)

/** The linked child the learning views read as, or null for a student reading their own */
export const useLearningChild = () => useContext(LearningChildContext)
