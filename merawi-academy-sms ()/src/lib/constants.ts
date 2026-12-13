export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8];

export const SECTIONS = ['A', 'B'];

export const TERMS = ['Term 1', 'Term 2', 'Term 3'];

export const SUBJECTS = [
  'Mathematics',
  'English',
  'Science',
  'Social Studies',
  'Amharic',
  'HPE',
  'Art',
];

export const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  transferred: 'Transferred',
  graduated: 'Graduated',
};

export function letterGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  if (score >= 50) return 'E';
  return 'F';
}

export function scoreColor(score: number): string {
  if (score >= 85) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
  if (score >= 70) return 'text-teal-600 bg-teal-50 border-teal-200';
  if (score >= 50) return 'text-amber-600 bg-amber-50 border-amber-200';
  return 'text-rose-600 bg-rose-50 border-rose-200';
}
