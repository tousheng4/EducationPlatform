/**
 * Shared TypeScript type definitions.
 * Field names follow the Java backend API convention (camelCase English).
 */

import type { RoleType } from '../constants';

// ============================================================
// API Response Wrapper Types
// ============================================================

export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
  requestId?: string;
}

export interface PageResult<T = unknown> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

// ============================================================
// Auth Types
// ============================================================

export interface LoginRequest {
  username: string;
  password: string;
}

/** Backend LoginResponse.UserSummary */
export interface UserSummary {
  id: number;
  username: string;
  realName: string;
  roles: RoleType[];
}

/** Backend LoginResponse */
export interface LoginResponse {
  token: string;
  user: UserSummary;
}

export interface UserInfo {
  id: number;
  username: string;
  realName: string;
  roles: RoleType[];
}

// ============================================================
// Course Types
// ============================================================

export interface Course {
  id: number;
  courseCode: string;
  courseName: string;
  status: string;
  createdAt: string;
}

export interface CourseSection {
  id: number;
  courseId: number;
  sectionTitle: string;
  sortOrder: number;
}

export interface ClassGroup {
  id: number;
  courseId: number;
  className: string;
  semester: string;
}

// ============================================================
// Document / Resource Types
// ============================================================

export interface KnowledgeDocument {
  id: number;
  courseId: number;
  sectionId: number;
  title: string;
  sourceInfo?: string;
  uploaderId: number;
  fileName: string;
  fileExt: string;
  fileSize: number;
  fileSizeBytes: number;
  mimeType?: string;
  filePath: string;
  storagePath: string;
  processingTaskId?: string;
  versionNo: string;
  reviewStatus: string;
  processingStatus: string;
  allowDownload: boolean;
  isVisible: boolean;
  previewText?: string;
  processingError?: string;
  reviewerId?: number;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Chat Types
// ============================================================

export interface ChatSession {
  id: number;
  userId: number;
  courseId: number;
  classGroupId?: number;
  sessionTitle: string;
  createdAt: string;
  /** Teacher view only */
  studentUsername?: string;
  studentRealName?: string;
  courseName?: string;
  classGroupName?: string;
}

export interface CitationItem {
  documentId: number;
  documentTitle: string;
  sectionTitle?: string;
  chunkIndex: number;
  quoteText: string;
  relevanceScore: number;
}

export interface ChatMessage {
  id: number;
  sessionId: number;
  role: 'user' | 'assistant';
  messageText: string;
  responseStatus?: string;
  citations?: CitationItem[];
  /** Backend may send ISO string, formatted local time, or Jackson numeric array */
  createdAt: string | number[];
}

// ============================================================
// Survey Types
// ============================================================

export interface Survey {
  id: number;
  courseId: number;
  title: string;
  description?: string;
  status: string;
  isAnonymous: boolean;
  createdAt: string | number[];
}

// ============================================================
// Review Types
// ============================================================

export interface ReviewRecord {
  id: number;
  documentId: number;
  reviewerId?: number;
  reviewerName?: string;
  action: string;
  comment?: string;
  createdAt: string;
}

// ============================================================
// Survey Types (extended)
// ============================================================

export type SurveyQuestionType =
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'TEXT'
  | 'RATING'
  | 'BOOLEAN';

/** Matches backend `SurveyService.SurveyQuestionView` JSON. */
export interface SurveyQuestion {
  id: number;
  surveyId: number;
  questionText: string;
  /** 题目说明 */
  description?: string | null;
  questionType: SurveyQuestionType;
  sortOrder: number;
  isRequired?: boolean;
  options?: SurveyOption[];
  ratingMin?: number | null;
  ratingMax?: number | null;
  ratingMinLabel?: string | null;
  ratingMaxLabel?: string | null;
  textMaxLength?: number | null;
  textPlaceholder?: string | null;
}

export interface SurveyOption {
  id: number;
  questionId?: number;
  optionText: string;
  sortOrder: number;
}

export interface SurveySubmission {
  id: number;
  surveyId: number;
  submitterId?: number;
  anonymousAtSubmission: boolean;
  submittedAt: string;
}

export interface SurveyAnswer {
  questionId: number;
  selectedOptionIds?: number[];
  textAnswer?: string;
}

export interface SurveyAnswerDto {
  questionId: number;
  questionType: string;
  questionText: string;
  selectedOptionIds?: number[];
  textAnswer?: string;
  selectedOptionTexts?: string[];
}

export interface SurveyQuestionStatistics {
  questionId: number;
  questionText: string;
  questionType: SurveyQuestionType;
  totalAnswers: number;
  optionCounts?: Record<string, number>;
  valueCounts?: Record<string, number>;
  textAnswers?: string[];
}

export interface SurveyStatistics {
  surveyId: number;
  totalSubmissions: number;
  isAnonymous: boolean;
  questions: SurveyQuestionStatistics[];
}

// ============================================================
// User / Role Types
// ============================================================

export interface User {
  id: number;
  username: string;
  realName: string;
  email?: string;
  studentNo?: string;
  status: 'ACTIVE' | 'DISABLED';
  roles: string[];
  createdAt: string;
}

// ============================================================
// Audit Log Types
// ============================================================

export interface AuditLog {
  id: number;
  userId?: number;
  action: string;
  targetType: string;
  targetId?: number;
  requestId?: string;
  ipAddress?: string;
  detailJson?: string;
  result: string;
  createdAt: string;
}

// ============================================================
// Learning Record Types
// ============================================================

export interface LearningRecord {
  id: number;
  studentId: number;
  courseId: number;
  actionType: string;
  targetType: string;
  targetId: number;
  createdAt: string;
}

export interface LearningRecordView {
  id: number;
  studentId: number;
  courseId: number;
  actionType: string;
  actionLabel: string;
  targetType: string;
  targetId: number;
  displayTitle: string;
  sectionTitle: string;
  actionTime: string;
  requestId?: string;
}

export interface LearningStatistics {
  courseId: number;
  todayActivityCount: number;
  thisWeekDocumentViewCount: number;
  chatQuestionCount: number;
  lastActivityTime: string | null;
  totalRecords: number;
}

// ============================================================
// System Health Types
// ============================================================

export interface SystemHealthStatus {
  database: 'UP' | 'DOWN' | 'UNKNOWN';
  aiService: 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';
  backend: 'UP' | 'DOWN';
  checkedAt: string;
}
