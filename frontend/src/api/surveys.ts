import request from './request'
import type { ApiResponse, Survey, SurveyQuestion, PageResult, SurveyQuestionType, SurveyStatistics, SurveyAnswer, SurveySubmission, SurveyAnswerDto, SurveyQuestionStatistics } from '../types'

export type { SurveyStatistics, SurveyQuestionStatistics }

export interface SurveyListParams {
  courseId?: number
  status?: string
  page?: number
  pageSize?: number
}

export interface CreateSurveyQuestionPayload {
  questionText: string
  questionType: SurveyQuestionType
  isRequired?: boolean
  description?: string
  options?: string[]
  rating?: {
    min?: number
    max?: number
    minLabel?: string
    maxLabel?: string
  }
  text?: {
    maxLength?: number
    placeholder?: string
  }
  yesNoLabels?: {
    trueLabel?: string
    falseLabel?: string
  }
}

export interface CreateSurveyRequest {
  courseId: number
  title: string
  description?: string
  isAnonymous: boolean
  /** 与后端一致：可省略或传空数组，保存为无题目的草稿 */
  questions?: CreateSurveyQuestionPayload[]
}

export interface SubmitSurveyRequest {
  answers: {
    questionId: number
    selectedOptionIds?: number[]
    textAnswer?: string
  }[]
}

export interface SurveyDetailResponse {
  survey: Survey
  questions: SurveyQuestion[]
}

export function unwrapSurveyList(data: unknown): Survey[] {
  if (Array.isArray(data)) return data as Survey[]
  if (
    data &&
    typeof data === 'object' &&
    Array.isArray((data as PageResult<Survey>).content)
  ) {
    return (data as PageResult<Survey>).content
  }
  return []
}

export function unwrapSurveyTotal(data: unknown): number {
  if (data && typeof data === 'object' && typeof (data as PageResult<Survey>).totalElements === 'number') {
    return (data as PageResult<Survey>).totalElements
  }
  if (Array.isArray(data)) return data.length
  return 0
}

export const surveysApi = {
  list: (params: SurveyListParams) =>
    request.get<ApiResponse<Survey[] | PageResult<Survey>>>('/surveys', { params }),

  detail: (id: number) =>
    request.get<ApiResponse<SurveyDetailResponse>>(`/surveys/${id}`),

  create: (data: CreateSurveyRequest) =>
    request.post<ApiResponse<Survey>>('/surveys', data),

  publish: (id: number) =>
    request.post<ApiResponse<Survey>>(`/surveys/${id}/publish`),

  close: (id: number) =>
    request.post<ApiResponse<Survey>>(`/surveys/${id}/close`),

  submit: (id: number, data: SubmitSurveyRequest) =>
    request.post<ApiResponse<void>>(`/surveys/${id}/submit`, data),

  statistics: (id: number) =>
    request.get<ApiResponse<SurveyStatistics>>(`/surveys/${id}/statistics`),

  getUserSubmission: (id: number) =>
    request.get<ApiResponse<SurveySubmission | null>>(`/surveys/${id}/submission`),

  getUserSubmissionAnswers: (id: number) =>
    request.get<ApiResponse<SurveyAnswerDto[]>>(`/surveys/${id}/submission/answers`),
}
