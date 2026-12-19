import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { passwordStrength } from '../lib/format';
import AuthLayout, { authBtn, authErr, authInput } from './AuthLayout';

export default function ResetPassword() {
  const { token } = useParams();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const strength = passwordStrength(password);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      const { user } = await api.resetPassword(token, password);
      setUser(user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Choose a new password" footer={<Link to="/login" className="font-medium text-indigo-600 underline hover:text-indigo-400">Back to sign in</Link>}>
      <form onSubmit={submit} className="flex flex-col gap-7">
        {error && <div role="alert" className={authErr}>{error}</div>}
        <div>
          <input className={authInput} type="password" required autoFocus placeholder="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {password && <p className="mt-1 text-xs text-slate-600">{strength.label} · 8+ characters with a letter and a number</p>}
        </div>
        <input className={authInput} type="password" required placeholder="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button type="submit" disabled={loading} className={authBtn}>{loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'UPDATE PASSWORD'}</button>
      </form>
    </AuthLayout>
  );
}
