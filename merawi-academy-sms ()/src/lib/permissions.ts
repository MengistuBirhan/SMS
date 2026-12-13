/**
 * Single source of truth for what each role may open or do in the UI.
 * This only decides what is SHOWN. The real enforcement is Row-Level Security in the database
 * (see supabase/migrations/*), so a hidden button can never be turned into access by editing the page.
 */
export type Role = 'admin' | 'teacher' | 'student' | 'parent' | 'staff';
export type Tab = 'dashboard' | 'students' | 'marks' | 'attendance' | 'reports' | 'admin' | 'teacher' | 'student' | 'parent';

const TABS: Record<Role, Tab[]> = {
  admin: ['dashboard', 'students', 'marks', 'attendance', 'reports', 'teacher', 'admin'],
  teacher: ['teacher'],
  student: ['student'],
  parent: ['parent'],
  staff: ['dashboard', 'students', 'reports'], // legacy read-only role
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrator',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
  staff: 'Staff (read-only)',
};

export const isRole = (r: unknown): r is Role => typeof r === 'string' && r in TABS;

export function canOpen(role: Role, tab: Tab): boolean {
  return TABS[role].includes(tab);
}

export function homeTab(role: Role): Tab {
  return TABS[role][0];
}

export function visibleTabs(role: Role): Tab[] {
  return TABS[role];
}

/** Fine-grained actions inside a page. */
export const can = {
  manageStudents: (r: Role) => r === 'admin',
  editReportRemarks: (r: Role) => r === 'admin',
  openAdminPanel: (r: Role) => r === 'admin',
};
