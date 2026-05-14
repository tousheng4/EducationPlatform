import request from './request'
import type { ApiResponse, Course, CourseSection, ClassGroup } from '../types'

export const coursesApi = {
  list: () =>
    request.get<ApiResponse<Course[]>>('/courses'),

  getSections: (courseId: number) =>
    request.get<ApiResponse<CourseSection[]>>(`/courses/${courseId}/sections`),

  createSection: (courseId: number, data: { sectionTitle: string; sectionNo?: string }) =>
    request.post<ApiResponse<CourseSection>>(`/courses/${courseId}/sections`, data),

  getClassGroups: (courseId: number) =>
    request.get<ApiResponse<ClassGroup[]>>(`/courses/${courseId}/class-groups`),

  getThemes: (courseId: number) =>
    request.get<ApiResponse<{ id: number; themeName: string; description?: string }[]>>(
      `/courses/${courseId}/ideology-themes`,
    ),
}
