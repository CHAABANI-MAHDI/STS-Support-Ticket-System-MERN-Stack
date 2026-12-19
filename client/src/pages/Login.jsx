import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout, { authBtn, authErr, authInput } from './AuthLayout';

const demoAccounts = [
  { label: 'Demo user', identifier: 'demo@sts.local', password: 'Demo@12345' },
  {
    label: 'Administrator',
    identifier: 'admin@sts.local',
    password: import.meta.env.DEV ? 'Admin@12345' : null,
  },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) return setError('Please provide your username/email and password.');
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Sign in" footer={<>Don't have an account?{' '}<Link to="/register" className="font-medium text-indigo-600 underline hover:text-indigo-400">Register</Link></>}>
      <>
        <form onSubmit={submit} className="flex flex-col gap-7" noValidate>
          {error && <div role="alert" className={authErr}>{error}</div>}
          <input className={authInput} placeholder="Email or Username" autoComplete="username" autoFocus value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          <div className="relative">
            <input className={`${authInput} pr-9`} type={show ? 'text' : 'password'} placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" tabIndex={-1} onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-slate-500 hover:text-slate-700">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button type="submit" disabled={loading} className={authBtn}>
            {loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'SIGN IN'}
          </button>
          <Link to="/forgot-password" className="text-center text-sm text-slate-800 transition-colors hover:text-slate-500">Forgot password?</Link>
        </form>
        {demoAccounts.length > 0 && (
          <section aria-label="Demo account credentials" className="mt-8 rounded-xl border border-indigo-200 bg-white/70 p-4">
            <h2 className="text-sm font-semibold text-slate-900">Demo accounts</h2>
            <p className="mt-1 text-xs text-slate-600">
              {import.meta.env.DEV
                ? 'Use an account to fill the sign-in form.'
                : 'Try the demo account. Administrator credentials are kept private.'}
            </p>
            <div className="mt-3 space-y-3">
              {demoAccounts.map((account) => (
                <div key={account.identifier} className="rounded-lg bg-indigo-50/80 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-800">{account.label}</p>
                    {account.password && (
                      <button
                        type="button"
                        onClick={() => {
                          setIdentifier(account.identifier);
                          setPassword(account.password);
                          setError('');
                        }}
                        className="shrink-0 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
                      >
                        Use account
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-slate-700"><span className="font-medium">Login:</span> {account.identifier}</p>
                  <p className="mt-1 text-xs text-slate-700">
                    <span className="font-medium">Password:</span> {account.password || 'Private — contact the administrator'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </>
    </AuthLayout>
  );
}
