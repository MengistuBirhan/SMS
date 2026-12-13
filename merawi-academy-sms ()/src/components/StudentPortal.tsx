import StudentAvatar from '@/components/StudentAvatar';
import { useYear } from '@/lib/year';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import ReportCardView from '@/components/ReportCard';
import { listRows, type Row } from '@/lib/admin';
import { reportError } from '@/lib/errors';
import PaymentSubmit from '@/components/PaymentSubmit';
import { printReceipt as openReceipt } from '@/lib/receipt';
import { openMaterial } from '@/lib/files';
import { TERMS, STATUS_LABELS, letterGrade, scoreColor } from '@/lib/constants';
import type { Attendance, Mark, ReportRemark, Student } from '@/lib/types';

type Sub = 'profile' | 'grades' | 'report' | 'attendance' | 'fees' | 'materials' | 'announcements' | 'schedule';
const SUBS: { id: Sub; label: string }[] = [
  { id: 'profile', label: 'My Profile' },
  { id: 'grades', label: 'My Grades' },
  { id: 'report', label: 'Report Card' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'fees', label: 'Fees & Payments' },
  { id: 'materials', label: 'Learning Materials' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'schedule', label: 'Class Schedule' },
];

const box = 'bg-white rounded-2xl border border-slate-200 shadow-sm p-5';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const money = (v: unknown) => Number(v ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  students: Student[];
  marks: Mark[];
  attendance: Attendance[];
  remarks: ReportRemark[];
  userId: string;
}

export default function StudentPortal({ students, marks, attendance, remarks, userId }: Props) {
  const { subjects: courseNames } = useYear();
  const me = students[0] ?? null; // RLS guarantees a student can only ever receive their own row
  const [sub, setSub] = useState<Sub>('profile');
  const [data, setData] = useState<Record<string, Row[]>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const names = ['fees', 'payments', 'materials', 'announcements', 'class_schedule', 'classes', 'courses', 'teachers', 'payment_submissions'];
      const res = await Promise.all(names.map(listRows));
      setData(Object.fromEntries(names.map((n, i) => [n, res[i]])));
      setError(null);
    } catch (e) {
      reportError(e, 'Portal.load');
      setError('Could not load your data. Please refresh the page.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const d = (t: string) => data[t] ?? [];
  const myClass = d('classes').find((c) => me && c.grade === me.grade && c.section === me.section);
  const billed = d('fees').reduce((a, f) => a + Number(f.amount), 0);
  const paid = d('payments').reduce((a, p) => a + Number(p.amount), 0);
  const balance = billed - paid;

  const byTerm = useMemo(() => {
    const out: Record<string, Record<string, number>> = {};
    marks.forEach((m) => { (out[m.subject] ??= {})[m.term] = Number(m.score); });
    return out;
  }, [marks]);
  const subjects = Array.from(new Set([...courseNames, ...marks.map((m) => m.subject)])).filter((s) => byTerm[s]);

  const attCounts = {
    present: attendance.filter((a) => a.status === 'present').length,
    late: attendance.filter((a) => a.status === 'late').length,
    absent: attendance.filter((a) => a.status === 'absent').length,
  };

  function printReceipt(p: Row) {
    openReceipt({
      payment: p,
      fee: d('fees').find((f) => f.id === p.fee_id),
      studentName: me?.full_name ?? '',
      className: me ? `Grade ${me.grade}${me.section}` : '',
      billed,
      paidTotal: paid,
    });
  }

  if (!me) {
    return <div className={`${box} text-center text-slate-500`}>Your account is not linked to a student record yet. Ask an administrator to link it under Admin → User Accounts.</div>;
  }

  const schedule = d('class_schedule');
  const periods = Array.from(new Set(schedule.map((s) => Number(s.period)))).sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SUBS.map((s) => (
          <button key={s.id} onClick={() => setSub(s.id)} className={`px-3 py-2 rounded-lg text-sm font-semibold ${sub === s.id ? 'bg-teal-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'}`}>{s.label}</button>
        ))}
      </div>
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl px-5 py-4 text-sm">{error}</div>}

      {sub === 'profile' && (
        <div className={box}>
          <div className="flex items-center gap-3 mb-4">
                <StudentAvatar student={me} className="w-14 h-14 text-base" />
                <h2 className="text-lg font-semibold text-slate-900">{me.full_name}</h2>
              </div>
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            {[
              ['Class', `Grade ${me.grade}${me.section}`],
              ['Gender', me.gender === 'M' ? 'Male' : 'Female'],
              ['Date of birth', me.date_of_birth ?? '—'],
              ['Status', STATUS_LABELS[me.status] ?? me.status],
              ['Guardian', me.guardian_name ?? '—'],
              ['Guardian phone', me.guardian_phone ?? '—'],
              ['Address', me.address ?? '—'],
            ].map(([k, v]) => (
              <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-900">{v}</dd></div>
            ))}
          </dl>
        </div>
      )}

      {sub === 'grades' && (
        <div className={`${box} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Subject</th>{TERMS.map((t) => <th key={t}>{t}</th>)}</tr></thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s} className="border-b border-slate-50">
                  <td className="py-2 font-medium">{s}</td>
                  {TERMS.map((t) => {
                    const v = byTerm[s]?.[t];
                    return <td key={t}>{v === undefined ? '—' : <span className={`px-2 py-0.5 rounded border ${scoreColor(v)}`}>{v} ({letterGrade(v)})</span>}</td>;
                  })}
                </tr>
              ))}
              {subjects.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-slate-400">No grades recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {sub === 'report' && (
        <ReportCardView students={students} marks={marks} attendance={attendance} remarks={remarks} selectedId={me.id} onSelect={() => {}} onRemarksChanged={() => {}} readOnly />
      )}

      {sub === 'attendance' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className={box}><p className="text-sm text-slate-500">Present</p><p className="text-3xl font-bold text-emerald-600">{attCounts.present}</p></div>
            <div className={box}><p className="text-sm text-slate-500">Late</p><p className="text-3xl font-bold text-amber-600">{attCounts.late}</p></div>
            <div className={box}><p className="text-sm text-slate-500">Absent</p><p className="text-3xl font-bold text-rose-600">{attCounts.absent}</p></div>
          </div>
          <div className={box}>
            {attendance.map((a) => (
              <div key={a.id} className="flex justify-between py-2 border-b border-slate-50 text-sm"><span>{a.date}</span><span className="capitalize">{a.status}</span></div>
            ))}
            {attendance.length === 0 && <p className="text-sm text-slate-400">No attendance recorded yet.</p>}
          </div>
        </div>
      )}

      {sub === 'fees' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className={box}><p className="text-sm text-slate-500">Total billed</p><p className="text-2xl font-bold">{money(billed)}</p></div>
            <div className={box}><p className="text-sm text-slate-500">Total paid</p><p className="text-2xl font-bold text-emerald-600">{money(paid)}</p></div>
            <div className={box}><p className="text-sm text-slate-500">Balance due</p><p className={`text-2xl font-bold ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>{money(balance)}</p></div>
          </div>
          <div className={box}>
            <h3 className="font-semibold mb-3">Fees</h3>
            {d('fees').map((f) => (
              <div key={String(f.id)} className="flex justify-between py-2 border-b border-slate-50 text-sm">
                <span>{String(f.title)} {f.term ? `· ${String(f.term)}` : ''}{f.due_date ? ` · due ${String(f.due_date)}` : ''}</span><span>{money(f.amount)}</span>
              </div>
            ))}
            {d('fees').length === 0 && <p className="text-sm text-slate-400">No fees recorded.</p>}
          </div>
          <PaymentSubmit studentId={me.id} submittedBy={userId} fees={d('fees')} payments={d('payments')} submissions={d('payment_submissions')} onChanged={load} onReceipt={printReceipt} />
          <div className={box}>
            <h3 className="font-semibold mb-3">Payment history & receipts</h3>
            {d('payments').map((p) => (
              <div key={String(p.id)} className="flex items-center justify-between py-2 border-b border-slate-50 text-sm">
                <span>{String(p.paid_at)} · {String(p.receipt_no)} · {String(p.method)}</span>
                <span className="flex items-center gap-2">{money(p.amount)}
                  <button onClick={() => printReceipt(p)} aria-label="Print receipt" className="p-2 text-slate-500 hover:text-teal-700"><Printer className="w-4 h-4" /></button>
                </span>
              </div>
            ))}
            {d('payments').length === 0 && <p className="text-sm text-slate-400">No payments yet.</p>}
          </div>
        </div>
      )}

      {sub === 'materials' && (
        <div className={box}>
          {d('materials').slice().reverse().map((m) => (
            <div key={String(m.id)} className="flex items-center justify-between py-2 border-b border-slate-50 text-sm">
              <div><p className="font-medium">{String(m.title)}</p><p className="text-slate-500">{String(m.description ?? '')}</p></div>
              <button onClick={() => openMaterial(String(m.file_path)).catch(() => setError('Could not open this file.'))} aria-label="Download" className="p-2 text-slate-500 hover:text-teal-700"><Download className="w-4 h-4" /></button>
            </div>
          ))}
          {d('materials').length === 0 && <p className="text-sm text-slate-400">No materials yet.</p>}
        </div>
      )}

      {sub === 'announcements' && (
        <div className={box}>
          {d('announcements').slice().reverse().map((n) => (
            <div key={String(n.id)} className="py-3 border-b border-slate-50 text-sm">
              <p className="font-medium">{String(n.title)}</p><p className="text-slate-600">{String(n.body)}</p>
              <p className="text-xs text-slate-400 mt-1">{new Date(String(n.created_at)).toLocaleString()}</p>
            </div>
          ))}
          {d('announcements').length === 0 && <p className="text-sm text-slate-400">No announcements yet.</p>}
        </div>
      )}

      {sub === 'schedule' && (
        <div className={`${box} overflow-x-auto`}>
          <h3 className="font-semibold mb-3">{myClass ? `Grade ${myClass.grade}${myClass.section}` : 'My class'} timetable</h3>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Period</th>{DAYS.map((x) => <th key={x}>{x}</th>)}</tr></thead>
            <tbody>
              {periods.map((p) => (
                <tr key={p} className="border-b border-slate-50 align-top">
                  <td className="py-2 font-medium">{p}</td>
                  {DAYS.map((day) => {
                    const s = schedule.find((x) => x.day === day && Number(x.period) === p);
                    const course = d('courses').find((c) => c.id === s?.course_id)?.name;
                    const teacher = d('teachers').find((t) => t.id === s?.teacher_id)?.full_name;
                    return <td key={day} className="py-2 pr-3">{s ? <><p>{String(course ?? '—')}</p><p className="text-xs text-slate-400">{[s.start_time, s.end_time].filter(Boolean).join('–')} {teacher ? `· ${String(teacher)}` : ''}</p></> : '—'}</td>;
                  })}
                </tr>
              ))}
              {periods.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-slate-400">No schedule published yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
