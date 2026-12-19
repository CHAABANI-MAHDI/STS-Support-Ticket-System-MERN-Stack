import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout, { authBtn, authErr, authInput } from './AuthLayout';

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
    </AuthLayout>
  );
}
