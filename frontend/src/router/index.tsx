/**
 * Centralized route configuration.
 * Route paths use English identifiers; Chinese labels come from i18n/.
 */

import React, { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Spin } from 'antd';

import { ADMIN_ROLES, RequireAuth, STUDENT_ROLES, TEACHER_ROLES } from './RequireAuth';

// Layouts
const StudentLayout = lazy(() => import('../layouts/StudentLayout'));
const TeacherLayout = lazy(() => import('../layouts/TeacherLayout'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));

// Auth pages
const LoginPage = lazy(() => import('../pages/login/LoginPage'));

// Student pages
const StudentHomePage = lazy(() => import('../pages/student/StudentHomePage'));
const StudentSectionPage = lazy(() => import('../pages/student/SectionPage'));
const StudentResourceDetailPage = lazy(() => import('../pages/student/ResourceDetailPage'));
const StudentLearningPage = lazy(() => import('../pages/student/StudentLearningPage'));
const StudentSurveyListPage = lazy(() => import('../pages/student/SurveyListPage'));
const StudentSurveyDetailPage = lazy(() => import('../pages/student/SurveyDetailPage'));
const ChatPage = lazy(() => import('../pages/student/ChatPage'));
const LearningRecordsPage = lazy(() => import('../pages/student/LearningRecordsPage'));

// Teacher pages
const TeacherDashboard = lazy(() => import('../pages/teacher/TeacherDashboard'));
const ResourceUploadPage = lazy(() => import('../pages/teacher/ResourceUploadPage'));
const TeacherResourceListPage = lazy(() => import('../pages/teacher/ResourceListPage'));
const TeacherSurveyPage = lazy(() => import('../pages/teacher/SurveyManagePage'));
const TeacherAnalyticsPage = lazy(() => import('../pages/teacher/AnalyticsPage'));
const TeacherChatLogsPage = lazy(() => import('../pages/teacher/ChatLogsPage'));

// Admin pages
const ReviewPage = lazy(() => import('../pages/admin/ReviewPage'));
const UserManagePage = lazy(() => import('../pages/admin/UserManagePage'));
const SystemLogsPage = lazy(() => import('../pages/admin/SystemLogsPage'));
const ApiStatusPage = lazy(() => import('../pages/admin/ApiStatusPage'));
const SystemHealthPage = lazy(() => import('../pages/admin/SystemHealthPage'));

// Error pages
const Page403 = lazy(() => import('../pages/error/Page403'));
const Page404 = lazy(() => import('../pages/error/Page404'));

const Loading = () => (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: '#F8F5F0',
  }}>
    <Spin size="large" tip={<span style={{ color: '#5C5C5C' }}>加载中...</span>} />
  </div>
);

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<Loading />}>{element}</Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: withSuspense(<LoginPage />),
  },
  {
    path: '/403',
    element: withSuspense(<Page403 />),
  },
  {
    path: '/404',
    element: withSuspense(<Page404 />),
  },

  // ── Student routes ──────────────────────────────────────────
  {
    path: '/student',
    element: withSuspense(
      <RequireAuth allowedRoles={STUDENT_ROLES}>
        <StudentLayout />
      </RequireAuth>,
    ),
    children: [
      { index: true, element: <Navigate to="/student/home" replace /> },
      { path: 'home', element: withSuspense(<StudentHomePage />) },
      { path: 'sections/:sectionId', element: withSuspense(<StudentSectionPage />) },
      { path: 'resources/:documentId', element: withSuspense(<StudentLearningPage />) },
      { path: 'surveys', element: withSuspense(<StudentSurveyListPage />) },
      { path: 'surveys/:surveyId', element: withSuspense(<StudentSurveyDetailPage />) },
      { path: 'chat', element: withSuspense(<ChatPage />) },
      { path: 'chat/:sessionId', element: withSuspense(<ChatPage />) },
      { path: 'records', element: withSuspense(<LearningRecordsPage />) },
    ],
  },

  // ── Teacher routes ──────────────────────────────────────────
  {
    path: '/teacher',
    element: withSuspense(
      <RequireAuth allowedRoles={TEACHER_ROLES}>
        <TeacherLayout />
      </RequireAuth>,
    ),
    children: [
      { index: true, element: <Navigate to="/teacher/dashboard" replace /> },
      { path: 'dashboard', element: withSuspense(<TeacherDashboard />) },
      { path: 'resources/upload', element: withSuspense(<ResourceUploadPage />) },
      { path: 'resources', element: withSuspense(<TeacherResourceListPage />) },
      { path: 'surveys', element: withSuspense(<TeacherSurveyPage />) },
      { path: 'analytics', element: withSuspense(<TeacherAnalyticsPage />) },
      { path: 'chat-logs', element: withSuspense(<TeacherChatLogsPage />) },
    ],
  },

  // ── Admin routes ─────────────────────────────────────────────
  {
    path: '/admin',
    element: withSuspense(
      <RequireAuth allowedRoles={ADMIN_ROLES}>
        <AdminLayout />
      </RequireAuth>,
    ),
    children: [
      { index: true, element: <Navigate to="/admin/reviews" replace /> },
      { path: 'reviews', element: withSuspense(<ReviewPage />) },
      { path: 'users', element: withSuspense(<UserManagePage />) },
      { path: 'system-logs', element: withSuspense(<SystemLogsPage />) },
      { path: 'api-status', element: withSuspense(<ApiStatusPage />) },
      { path: 'system-health', element: withSuspense(<SystemHealthPage />) },
    ],
  },

  {
    path: '*',
    element: <Navigate to="/404" replace />,
  },
]);
