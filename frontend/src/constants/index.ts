/**
 * Application-wide constants.
 * All values are English identifiers — Chinese display text lives in i18n/.
 */

export const ROLES = {
  STUDENT: 'STUDENT',
  TEACHER: 'TEACHER',
  COURSE_ADMIN: 'COURSE_ADMIN',
  SYS_ADMIN: 'SYS_ADMIN',
} as const;

export type RoleType = (typeof ROLES)[keyof typeof ROLES];

export const REVIEW_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

export const PROCESSING_STATUS = {
  NOT_PROCESSED: 'NOT_PROCESSED',
  PROCESSING: 'PROCESSING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
} as const;

export const SURVEY_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  CLOSED: 'CLOSED',
} as const;

export const CHAT_RESPONSE_STATUS = {
  SUCCESS: 'SUCCESS',
  GENERAL_ANSWER: 'GENERAL_ANSWER',
  NO_EVIDENCE: 'NO_EVIDENCE',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
  FAILED: 'FAILED',
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_INFO: 'user_info',
  USER_ROLES: 'user_roles',
} as const;

// 生产环境用 /api/v1 (通过 nginx/vite proxy 转发)，开发环境保持相对路径
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const PAGE_SIZE_DEFAULT = 20;
export const PAGE_SIZE_OPTIONS = ['10', '20', '50', '100'];

/** Max upload file size in bytes (50 MB) */
export const MAX_UPLOAD_SIZE_BYTES = 50 * 1024 * 1024;

export const SUPPORTED_UPLOAD_FORMATS = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/markdown',
];
