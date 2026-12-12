import { apiClient } from '#/api/client'
import type {
  CreateTestInput,
  MarkTestAttemptInput,
  RecordTestResultsInput,
  SaveTestAnswerInput,
  SaveTestQuestionsInput,
  StudentTest,
  StudentTestView,
  Test,
  TestAttemptReview,
  TestGroup,
  TestQuestionList,
  TestSheet,
  UpdateTestInput,
} from '@shigjetademy/shared/tests'

type TestParams = {
  organizationId: string
  testId: string
}

type ListParams = {
  organizationId: string
  groupId: string
}

type CreateParams = {
  organizationId: string
  input: CreateTestInput
}

type UpdateParams = TestParams & {
  input: UpdateTestInput
}

type RecordParams = TestParams & {
  input: RecordTestResultsInput
}

type QuestionsParams = TestParams & {
  input: SaveTestQuestionsInput
}

type AnswerParams = TestParams & {
  questionId: string
  input: SaveTestAnswerInput
}

type StudentParams = TestParams & {
  studentId: string
}

type MarkParams = StudentParams & {
  input: MarkTestAttemptInput
}

const testsPath = (organizationId: string) => `/organizations/${organizationId}/tests`

const testPath = ({ organizationId, testId }: TestParams) => `${testsPath(organizationId)}/${testId}`

export const testsApi = {
  listGroups: (organizationId: string) => apiClient.get<TestGroup[]>(`${testsPath(organizationId)}/groups`),
  list: ({ organizationId, groupId }: ListParams) => apiClient.get<Test[]>(testsPath(organizationId), { params: { group_id: groupId } }),
  create: ({ organizationId, input }: CreateParams) => apiClient.post<Test, CreateTestInput>(testsPath(organizationId), input),
  update: ({ input, ...params }: UpdateParams) => apiClient.put<Test, UpdateTestInput>(testPath(params), input),
  remove: (params: TestParams) => apiClient.delete<{ id: string }>(testPath(params)),
  listMine: ({ organizationId, studentId }: { organizationId: string; studentId: string | null }) =>
    apiClient.get<StudentTest[]>(studentId ? `/organizations/${organizationId}/me/children/${studentId}/tests` : `${testsPath(organizationId)}/mine`),
  get: (params: TestParams) => apiClient.get<TestSheet>(testPath(params)),
  recordResults: ({ input, ...params }: RecordParams) => apiClient.put<TestSheet, RecordTestResultsInput>(`${testPath(params)}/results`, input),
  listQuestions: (params: TestParams) => apiClient.get<TestQuestionList>(`${testPath(params)}/questions`),
  saveQuestions: ({ input, ...params }: QuestionsParams) => apiClient.put<TestQuestionList, SaveTestQuestionsInput>(`${testPath(params)}/questions`, input),
  getAttempt: (params: TestParams) => apiClient.get<StudentTestView>(`${testPath(params)}/attempt`),
  startAttempt: (params: TestParams) => apiClient.post<StudentTestView>(`${testPath(params)}/attempt`),
  saveAnswer: ({ questionId, input, ...params }: AnswerParams) => apiClient.put<StudentTestView, SaveTestAnswerInput>(`${testPath(params)}/attempt/answers/${questionId}`, input),
  submitAttempt: (params: TestParams) => apiClient.post<StudentTestView>(`${testPath(params)}/attempt/submit`),
  reviewAttempt: ({ studentId, ...params }: StudentParams) => apiClient.get<TestAttemptReview>(`${testPath(params)}/attempts/${studentId}`),
  markAttempt: ({ studentId, input, ...params }: MarkParams) => apiClient.put<TestAttemptReview, MarkTestAttemptInput>(`${testPath(params)}/attempts/${studentId}/marks`, input),
  release: (params: TestParams) => apiClient.post<TestSheet>(`${testPath(params)}/release`),
}
