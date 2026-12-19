import { useState } from 'react';
import { api } from '../../api/client';
import { Button, Field, FormError, ghostBtn, inputCls, Modal, Select } from '../../components/ui';
import { CATEGORIES, PRIORITIES, STATUSES } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';

export default function EditTicketModal({ ticket, admins, onClose, onSaved }) {
  const { isAdmin } = useAuth();
  const [form, setForm] = useState({
    title: ticket.title, description: ticket.description, category: ticket.category, priority: ticket.priority,
    status: ticket.status, assignee: ticket.assignee?._id || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const body = { title: form.title, description: form.description, category: form.category, priority: form.priority };
      if (isAdmin) { body.status = form.status; body.assignee = form.assignee; }
      const { ticket: t } = await api.updateTicket(ticket._id, body);
      onSaved(t); onClose();
    } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <Modal title={`Edit ${ticket.ticketId}`} onClose={onClose} size="max-w-2xl"
      footer={<><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button><Button type="submit" form="edit-ticket" loading={saving}>Save Changes</Button></>}>
      <form id="edit-ticket" onSubmit={submit} className="space-y-5">
        <FormError>{error}</FormError>
        <Field label="Title" required>{(id) => <input id={id} className={inputCls} required minLength={3} maxLength={140} value={form.title} onChange={(e) => set('title')(e.target.value)} />}</Field>
        <Field label="Description" required>{(id) => <textarea id={id} rows={5} required maxLength={5000} className={`${inputCls} resize-none`} value={form.description} onChange={(e) => set('description')(e.target.value)} />}</Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category">{(id) => <Select id={id} value={form.category} onChange={set('category')} options={CATEGORIES} />}</Field>
          <Field label="Priority">{(id) => <Select id={id} value={form.priority} onChange={set('priority')} options={PRIORITIES} />}</Field>
          {isAdmin && <>
            <Field label="Status">{(id) => <Select id={id} value={form.status} onChange={set('status')} options={STATUSES} />}</Field>
            <Field label="Assignee">{(id) => <Select id={id} value={form.assignee} onChange={set('assignee')} options={[{ value: '', label: '— Unassigned —' }, ...admins.map((a) => ({ value: a._id, label: a.name || a.username }))]} />}</Field>
          </>}
        </div>
      </form>
    </Modal>
  );
}
