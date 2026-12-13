import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { SCHOOL_NAME, DEVELOPER } from '@/lib/brand';
import { linkError } from '@/lib/recovery';
import ThemeToggle from '@/components/ThemeToggle';

const field = 'w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500';

export default function Login({ noAccess, onSignOut }: { noAccess?: boolean; onSignOut?: () => void }) {
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(linkError ? 'That email link is invalid or has expired. Please request a new one.' : null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      // the same answer whether or not the address has an account
      setMsg(error ? 'Could not send the email. Please wait a few minutes and try again.' : 'If this email has an account, a reset link has been sent. Check your inbox and spam folder.');
    } else if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg('Incorrect email or password.');
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
      if (error) setMsg(/database error|invited/i.test(error.message) ? 'This email has not been invited. Ask an administrator to add it under Admin → User Accounts.' : error.message);
      else if (!data.session) setMsg('Account created. Check your email to confirm it, then sign in.');
    }
    setBusy(false);
  }

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="absolute top-3 right-3"><ThemeToggle /></div>
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-sm p-7 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-cyan-600 flex items-center justify-center"><GraduationCap className="w-5 h-5 text-white" /></div>
          <div className="leading-tight"><h1 className="font-bold text-slate-900 text-lg">{SCHOOL_NAME}</h1><p className="text-xs text-slate-500">Student Management System</p></div>
        </div>
        {noAccess && (
          <p className="text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3">
            Your account has no access yet. Make sure you confirmed your email (check your inbox), then ask an administrator to activate it under User Accounts.
            {onSignOut && <button type="button" onClick={onSignOut} className="block mt-2 font-semibold underline">Sign out</button>}
          </p>
        )}
        {!noAccess && (
          <>
            {mode === 'up' && <input className={field} placeholder="Full name" required value={name} onChange={(e) => setName(e.target.value)} />}
            <input className={field} type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            {mode !== 'forgot' && <input className={field} type="password" placeholder="Password (min 6 characters)" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />}
            {mode === 'in' && <button type="button" onClick={() => { setMode('forgot'); setMsg(null); }} className="block ml-auto text-sm font-semibold text-teal-700">Forgot password?</button>}
            {msg && <p role="status" className="text-sm text-slate-700">{msg}</p>}
            <button disabled={busy} className="w-full py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-500 disabled:opacity-50">
              {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset link'}
            </button>
            <button type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }} className="w-full text-sm text-slate-500 hover:text-slate-800">
              {mode === 'in' ? 'First time? Create your account' : mode === 'up' ? 'Already have an account? Sign in' : 'Back to sign in'}
            </button>
          </>
        )}
        <p className="pt-2 text-center text-[11px] text-slate-400">Developed by {DEVELOPER}</p>
      </form>
    </div>
  );
}
