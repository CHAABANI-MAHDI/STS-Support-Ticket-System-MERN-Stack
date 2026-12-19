import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, PRIORITIES } from '../lib/format';
import { Button, Field, FormError, ghostBtn, inputCls, Modal, Select } from './ui';
import FileDropzone from './FileDropzone';

const empty = { title: '', description: '', category: 'TECHNICAL', priority: 'medium', assignee: '' };

export default function CreateTicketModal({ onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState(empty);
  const [files, setFiles] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => { api.admins().then((d) => setAdmins(d.data)).catch(() => {}); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append('files', f));
      const { ticket } = await api.createTicket(fd);
      toast.success(`${ticket.ticketId} created`, 'Ticket submitted');
      onCreated?.(ticket);
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal title="Create New Ticket" onClose={onClose} size="max-w-2xl"
      footer={<>
        <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
        <Button type="submit" form="create-ticket" loading={saving}>Create Ticket</Button>
      </>}>
      <form id="create-ticket" onSubmit={submit} className="space-y-5">
        <FormError>{error}</FormError>
        <Field label="Title" required>
          {(id) => <input id={id} className={inputCls} value={form.title} maxLength={140} required minLength={3} placeholder="Short summary of the problem" onChange={(e) => set('title')(e.target.value)} />}
        </Field>
        <Field label="Description" required>
          {(id) => <textarea id={id} rows={5} className={`${inputCls} resize-none`} value={form.description} maxLength={5000} required placeholder="What happened? What did you expect? Any steps to reproduce?" onChange={(e) => set('description')(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category">{(id) => <Select id={id} value={form.category} onChange={set('category')} options={CATEGORIES} />}</Field>
          <Field label="Priority">{(id) => <Select id={id} value={form.priority} onChange={set('priority')} options={PRIORITIES} />}</Field>
        </div>
        <Field label="Assign to admin (optional)">
          {(id) => <Select id={id} value={form.assignee} onChange={set('assignee')}
            options={[{ value: '', label: '— Unassigned —' }, ...admins.map((a) => ({ value: a._id, label: a.name || a.username }))]} />}
        </Field>
        <Field label="Attachments (optional)"><FileDropzone files={files} onChange={setFiles} onError={setError} /></Field>
      </form>
    </Modal>
  );
}
