import { useState } from 'react';
import { Mail, MapPin, UserCircle, Building2, KeyRound } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Button, cardCls, Field, FormError, ghostBtn, gradientBtn, inputCls, Modal, PasswordInput } from '../components/ui';
import { fullDate, passwordStrength } from '../lib/format';

const PREFS = [
  { key: 'email', label: 'Email notifications', description: 'Also receive notifications by email' },
  { key: 'tickets', label: 'New tickets', description: 'When a ticket is created or assigned to you' },
  { key: 'replies', label: 'Replies', description: 'When someone replies on your tickets' },
  { key: 'resolved', label: 'Resolved tickets', description: 'When tickets are marked as resolved' },
];

function Item({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-700/50 dark:text-slate-300"><Icon className="h-4 w-4" /></div>
      <div className="min-w-0"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className="truncate text-sm font-medium text-slate-900 dark:text-white">{value || '—'}</p></div>
    </div>
  );
}

function EditProfileModal({ user, onClose }) {
  const { setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name || '', email: user.email, department: user.department || '', location: user.location || '', bio: user.bio || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const on = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try { const { user: u } = await api.updateProfile(f); setUser(u); toast.success('Profile updated'); onClose(); }
    catch (err) { setError(err.message); setSaving(false); }
  };
  return (
    <Modal title="Edit Profile" onClose={onClose} size="max-w-2xl"
      footer={<><button onClick={onClose} className={ghostBtn}>Cancel</button><Button type="submit" form="edit-profile" loading={saving}>Save Changes</Button></>}>
      <form id="edit-profile" onSubmit={submit} className="space-y-4">
        <FormError>{error}</FormError>
        <Field label="Full name" required>{(id) => <input id={id} required maxLength={80} className={inputCls} value={f.name} onChange={on('name')} />}</Field>
        <Field label="Email" required>{(id) => <input id={id} type="email" required className={inputCls} value={f.email} onChange={on('email')} />}</Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Department">{(id) => <input id={id} maxLength={80} className={inputCls} value={f.department} onChange={on('department')} />}</Field>
          <Field label="Location">{(id) => <input id={id} maxLength={80} className={inputCls} value={f.location} onChange={on('location')} />}</Field>
        </div>
        <Field label="Bio">{(id) => <textarea id={id} rows={3} maxLength={500} className={`${inputCls} resize-none`} value={f.bio} onChange={on('bio')} />}</Field>
      </form>
    </Modal>
  );
}

function ChangePasswordModal({ onClose }) {
  const { setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const on = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const strength = passwordStrength(f.newPassword);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (f.newPassword !== f.confirm) return setError('New passwords do not match.');
    setSaving(true);
    try {
      const { user: u } = await api.changePassword({ currentPassword: f.currentPassword, newPassword: f.newPassword });
      setUser(u); toast.success('Password updated. Other devices have been signed out.'); onClose();
    } catch (err) { setError(err.message); setSaving(false); }
  };
  return (
    <Modal title="Change Password" onClose={onClose} size="max-w-md"
      footer={<><button onClick={onClose} className={ghostBtn}>Cancel</button><Button type="submit" form="change-pw" loading={saving}>Update Password</Button></>}>
      <form id="change-pw" onSubmit={submit} className="space-y-4">
        <FormError>{error}</FormError>
        <Field label="Current password" required>{(id) => <PasswordInput id={id} required autoComplete="current-password" value={f.currentPassword} onChange={on('currentPassword')} />}</Field>
        <Field label="New password" required hint={f.newPassword ? `${strength.label} · 8+ characters with a letter and a number` : undefined}>{(id) => <PasswordInput id={id} required autoComplete="new-password" value={f.newPassword} onChange={on('newPassword')} />}</Field>
        <Field label="Confirm new password" required>{(id) => <PasswordInput id={id} required autoComplete="new-password" value={f.confirm} onChange={on('confirm')} />}</Field>
      </form>
    </Modal>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const togglePref = async (key) => {
    const prev = user;
    const next = { ...user, notificationPrefs: { ...user.notificationPrefs, [key]: !user.notificationPrefs[key] } };
    setUser(next); // optimistic
    try { const { user: u } = await api.updateProfile({ notificationPrefs: { [key]: next.notificationPrefs[key] } }); setUser(u); }
    catch (e) { setUser(prev); toast.error(e.message); }
  };

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your account settings and preferences</p>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className={`${cardCls} h-fit p-6`}>
          <div className="mb-6 flex flex-col items-center text-center">
            <Avatar name={user.name || user.username} size="lg" className="mb-4" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user.name}</h2>
            <p className="text-sm capitalize text-slate-600 dark:text-slate-300">{user.role === 'admin' ? 'Administrator' : 'User'}</p>
            <p className="mt-1 text-xs text-slate-500">@{user.username}</p>
          </div>
          <div className="space-y-4">
            <Item icon={Mail} label="Email" value={user.email} />
            <Item icon={Building2} label="Department" value={user.department} />
            <Item icon={MapPin} label="Location" value={user.location} />
            <Item icon={UserCircle} label="Member since" value={fullDate(user.createdAt)} />
          </div>
          <button onClick={() => setEditing(true)} className={`${gradientBtn} mt-6 w-full`}>Edit Profile</button>
        </div>

        <div className="space-y-8 lg:col-span-2">
          <div className={`${cardCls} p-6`}>
            <h3 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">Bio</h3>
            <p className="whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{user.bio || <span className="text-slate-400">No bio yet — add one from Edit Profile.</span>}</p>
          </div>

          <div className={`${cardCls} p-6`}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Notification Preferences</h3>
            <div className="space-y-5">
              {PREFS.map((p) => (
                <div key={p.key} className="flex items-start justify-between gap-4">
                  <div><h4 className="font-medium text-slate-900 dark:text-white">{p.label}</h4><p className="text-sm text-slate-500">{p.description}</p></div>
                  <button role="switch" aria-checked={!!user.notificationPrefs?.[p.key]} aria-label={p.label} onClick={() => togglePref(p.key)}
                    className={`relative h-6 w-12 shrink-0 rounded-full transition-colors ${user.notificationPrefs?.[p.key] ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${user.notificationPrefs?.[p.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className={`${cardCls} p-6`}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Security</h3>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="font-medium text-slate-900 dark:text-white">Password</h4>
                <p className="text-sm text-slate-500">{user.passwordChangedAt ? `Last changed ${fullDate(user.passwordChangedAt)}` : 'Set when you created your account'}</p>
              </div>
              <button onClick={() => setChangingPw(true)} className={ghostBtn}><KeyRound className="h-4 w-4" />Change</button>
            </div>
          </div>
        </div>
      </div>
      {editing && <EditProfileModal user={user} onClose={() => setEditing(false)} />}
      {changingPw && <ChangePasswordModal onClose={() => setChangingPw(false)} />}
    </div>
  );
}
