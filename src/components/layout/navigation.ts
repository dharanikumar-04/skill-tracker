import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  Compass,
  FileCheck2,
  Flag,
  FolderGit2,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Shield,
  TerminalSquare,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/types/domain'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
}

export const studentNavigation: NavItem[] = [
  { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
  { label: 'My Roadmap', to: '/student/roadmap', icon: Compass },
  { label: 'Missions & Tasks', to: '/student/tasks', icon: CheckSquare },
  { label: 'Labs', to: '/student/labs', icon: TerminalSquare },
  { label: 'My Skills', to: '/student/skills', icon: Shield },
  { label: 'Calendar', to: '/student/calendar', icon: CalendarDays },
  { label: 'Submissions', to: '/student/submissions', icon: FileCheck2 },
  { label: 'Inbox', to: '/student/inbox', icon: Inbox },
  { label: 'Learning Portfolio', to: '/student/portfolio', icon: BookOpen },
]

export const professorNavigation: NavItem[] = [
  { label: 'Overview', to: '/professor', icon: LayoutDashboard, end: true },
  { label: 'Student Progress', to: '/professor/progress', icon: TrendingUp },
  { label: 'Review Center', to: '/professor/reviews', icon: ClipboardCheck },
  { label: 'Roadmap & Milestones', to: '/professor/roadmap', icon: Flag },
  { label: 'Skill Assessment', to: '/professor/skills', icon: Award },
  { label: 'Feedback & Communication', to: '/professor/feedback', icon: MessageSquare },
  { label: 'Reports', to: '/professor/reports', icon: BarChart3 },
]

export function getNavigationForRole(role: UserRole): NavItem[] {
  return role === 'professor' ? professorNavigation : studentNavigation
}

export const brandIcon = FolderGit2
