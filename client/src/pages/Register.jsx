import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { passwordStrength } from '../lib/format';
import AuthLayout, { authBtn, authErr, authInput } from './AuthLayout';

const BAR = ['bg-slate-300', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500'];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ username: '', name: '', email: '', confirmEmail: '', password: '', confirmPassword: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const on = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const emailsMatch = f.confirmEmail && f.email.toLowerCase() === f.confirmEmail.toLowerCase();
  const emailsDiffer = f.confirmEmail && !emailsMatch;
  const pwMatch = f.confirmPassword && f.password === f.confirmPassword;
  const pwDiffer = f.confirmPassword && !pwMatch;
  const strength = passwordStrength(f.password);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.username || !f.email || !f.password) return setError('Please complete all required fields.');
    if (emailsDiffer || !f.confirmEmail) return setError('Emails do not match.');
    if (pwDiffer || !f.confirmPassword) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await register({ username: f.username.trim(), name: f.name.trim() || undefined, email: f.email.trim(), password: f.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const Mark = ({ ok, bad }) => (ok ? <Check className="h-5 w-5 shrink-0 text-green-600" /> : bad ? <X className="h-5 w-5 shrink-0 text-red-500" /> : null);

  return (
    <AuthLayout title="Sign up" footer={<>Already have an account?{' '}<Link to="/login" className="font-medium text-indigo-600 underline hover:text-indigo-400">Login</Link></>}>
      <div className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50/80 p-4 text-sm">
        <p className="font-semibold text-slate-900">Want to try the demo first?</p>
        <p className="mt-1 text-slate-700">
          Go to <Link to="/login" className="font-medium text-indigo-700 underline hover:text-indigo-500">sign in</Link> and use your demo user or administrator credentials.
        </p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
        {error && <div role="alert" className={authErr}>{error}</div>}
        <input className={authInput} placeholder="Username" autoComplete="username" autoFocus value={f.username} onChange={on('username')} />
        <input className={authInput} placeholder="Full name (optional)" autoComplete="name" value={f.name} onChange={on('name')} />
        <input className={authInput} type="email" placeholder="Email" autoComplete="email" value={f.email} onChange={on('email')} />
        <div>
          <div className="flex items-center border-b-2 border-slate-300 focus-within:border-indigo-500">
            <input className={`${authInput} border-b-0`} type="email" placeholder="Confirm Email" autoComplete="off" value={f.confirmEmail} onChange={on('confirmEmail')} />
            <Mark ok={emailsMatch} bad={emailsDiffer} />
          </div>
          {emailsDiffer && <p className="mt-1 text-xs text-red-500">Emails do not match</p>}
        </div>
        <div>
          <div className="relative">
            <input className={`${authInput} pr-9`} type={show ? 'text' : 'password'} placeholder="Password" autoComplete="new-password" value={f.password} onChange={on('password')} />
            <button type="button" tabIndex={-1} onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-slate-500 hover:text-slate-700">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {f.password && (
            <div className="mt-2">
              <div className="flex gap-1">{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= strength.score ? BAR[strength.score] : 'bg-slate-200'}`} />)}</div>
              <p className="mt-1 text-xs text-slate-600">{strength.label} · 8+ characters with a letter and a number</p>
            </div>
          )}
        </div>
        <div>
          <div className="flex items-center border-b-2 border-slate-300 focus-within:border-indigo-500">
            <input className={`${authInput} border-b-0`} type={show ? 'text' : 'password'} placeholder="Confirm Password" autoComplete="new-password" value={f.confirmPassword} onChange={on('confirmPassword')} />
            <Mark ok={pwMatch} bad={pwDiffer} />
          </div>
          {pwDiffer && <p className="mt-1 text-xs text-red-500">Passwords do not match</p>}
        </div>
        <button type="submit" disabled={loading} className={authBtn}>{loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'SIGN UP'}</button>
      </form>
    </AuthLayout>
  );
}
