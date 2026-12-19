import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { api } from '../api/client';
import AuthLayout, { authBtn, authErr, authInput } from './AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try { await api.forgotPassword(email.trim()); setSent(true); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Forgot password" subtitle="Enter your email and we'll send you a reset link."
      footer={<Link to="/login" className="font-medium text-indigo-600 underline hover:text-indigo-400">Back to sign in</Link>}>
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <MailCheck className="h-12 w-12 text-emerald-600" />
          <p className="text-slate-700">If <b>{email}</b> is registered, a reset link is on its way. It expires in 30 minutes.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-7">
          {error && <div role="alert" className={authErr}>{error}</div>}
          <input className={authInput} type="email" required placeholder="Email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={loading} className={authBtn}>{loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'SEND RESET LINK'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
