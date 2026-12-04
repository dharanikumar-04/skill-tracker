import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PortalShell } from '@/components/layout/PortalShell'
import { StudentPortalShell } from '@/components/layout/StudentPortalShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { ChangePasswordPage } from '@/features/auth/ChangePasswordPage'
import { RedirectAuthenticated, RequireAuth, RequireRole } from '@/features/auth/RouteGuards'
import { NotFoundPage } from '@/components/layout/NotFoundPage'
import { StudentDashboardPage } from '@/features/student-dashboard/StudentDashboardPage'
import { RoadmapPage } from '@/features/roadmap/RoadmapPage'
import { TasksPage } from '@/features/tasks/TasksPage'
import { CalendarPage } from '@/features/calendar/CalendarPage'
import { LabsPage } from '@/features/labs/LabsPage'
import { SubmissionsPage } from '@/features/submissions/SubmissionsPage'
import { ProfessorOverviewPage } from '@/features/professor-overview/ProfessorOverviewPage'
import { StudentProgressPage } from '@/features/professor-overview/StudentProgressPage'
import { ReviewCenterPage } from '@/features/reviews/ReviewCenterPage'
import { InboxPage } from '@/features/inbox/InboxPage'
import { FeedbackPage } from '@/features/feedback/FeedbackPage'
import { StudentSkillsPage } from '@/features/skills/StudentSkillsPage'
import { ProfessorSkillAssessmentPage } from '@/features/skills/ProfessorSkillAssessmentPage'
import { ProfessorRoadmapMilestonesPage } from '@/features/milestones/ProfessorRoadmapMilestonesPage'
import { LearningPortfolioPage } from '@/features/portfolio/LearningPortfolioPage'
import { ProfessorReportsPage } from '@/features/reports/ProfessorReportsPage'

export const router = createBrowserRouter(
  [
  {
    element: <RedirectAuthenticated />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/change-password', element: <ChangePasswordPage /> },
      {
        path: '/student',
        element: <RequireRole allowedRole="student" />,
        children: [
          {
            element: <StudentPortalShell />,
            children: [
              {
                index: true,
                element: <StudentDashboardPage />,
              },
              {
                path: 'roadmap',
                element: <RoadmapPage />,
              },
              {
                path: 'tasks',
                element: <TasksPage />,
              },
              {
                path: 'labs',
                element: <LabsPage />,
              },
              {
                path: 'skills',
                element: <StudentSkillsPage />,
              },
              {
                path: 'calendar',
                element: <CalendarPage />,
              },
              {
                path: 'submissions',
                element: <SubmissionsPage />,
              },
              {
                path: 'inbox',
                element: <InboxPage />,
              },
              {
                path: 'portfolio',
                element: <LearningPortfolioPage />,
              },
            ],
          },
        ],
      },
      {
        path: '/professor',
        element: <RequireRole allowedRole="professor" />,
        children: [
          {
            element: <PortalShell />,
            children: [
              {
                index: true,
                element: <ProfessorOverviewPage />,
              },
              {
                path: 'progress',
                element: <StudentProgressPage />,
              },
              {
                path: 'reviews',
                element: <ReviewCenterPage />,
              },
              {
                path: 'roadmap',
                element: <ProfessorRoadmapMilestonesPage />,
              },
              {
                path: 'skills',
                element: <ProfessorSkillAssessmentPage />,
              },
              {
                path: 'feedback',
                element: <FeedbackPage />,
              },
              {
                path: 'reports',
                element: <ProfessorReportsPage />,
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '*', element: <NotFoundPage /> },
],
  { basename: import.meta.env.BASE_URL },
)
