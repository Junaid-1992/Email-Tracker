import { useState } from 'react';
import { X } from 'lucide-react';
import { useSendEmail, useImapAccounts } from '../../hooks/useEmails';

export default function ComposeModal({ replyTo, onClose }) {
  const { data: accounts = [] } = useImapAccounts();
  const sendEmail = useSendEmail();

  const [form, setForm] = useState({
    imapAccountId: accounts[0]?._id || '',
    to: replyTo?.from || '',
    subject: replyTo ? `Re: ${replyTo.subject}` : '',
    text: replyTo
      ? `\n\n--- Original message ---\nFrom: ${replyTo.from}\n\n${replyTo.text || ''}`
      : '',
  });

  async function handleSubmit(e) {
    e.preventDefault();
    await sendEmail.mutateAsync(form);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="card w-full max-w-xl mx-4 mb-4 sm:mb-0">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h3 className="font-semibold text-white">
            {replyTo ? 'Reply' : 'New Email'}
          </h3>
          <button onClick={onClose} className="btn-ghost p-1">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          {/* Account selector */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">From Account</label>
            <select
              className="input text-sm"
              value={form.imapAccountId}
              onChange={(e) => setForm({ ...form, imapAccountId: e.target.value })}
              required
            >
              {accounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">To</label>
            <input
              className="input text-sm"
              type="email"
              value={form.to}
              onChange={(e) => setForm({ ...form, to: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Subject</label>
            <input
              className="input text-sm"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Message</label>
            <textarea
              className="input text-sm resize-none"
              rows={8}
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={sendEmail.isPending}>
              {sendEmail.isPending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
