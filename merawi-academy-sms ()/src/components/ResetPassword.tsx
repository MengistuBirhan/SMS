import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { finishRecovery } from '@/lib/recovery';

const field = 'w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500';

export default function ResetPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== repeat) { setMsg('The two passwords do not match.'); return; }
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    finishRecovery();
    onDone();
  }

  async function cancel() {
    finishRecovery();
    await supabase.auth.signOut();
    onDone();
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-sm p-7 space-y-4">
        <h1 className="font-bold text-slate-900 text-lg">Set a new password</h1>
        <input className={field} type="password" placeholder="New password (min 6 characters)" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <input className={field} type="password" placeholder="Repeat new password" minLength={6} required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        {msg && <p className="text-sm text-rose-600">{msg}</p>}
        <button disabled={busy} className="w-full py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-500 disabled:opacity-50">
          {busy ? 'Please wait…' : 'Save new password'}
        </button>
        <button type="button" onClick={cancel} className="w-full text-sm text-slate-500 hover:text-slate-800">Cancel</button>
      </form>
    </div>
  );
}
