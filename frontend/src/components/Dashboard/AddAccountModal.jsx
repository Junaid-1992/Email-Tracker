// import { useState } from 'react';
// import { X } from 'lucide-react';
// import { useCreateImapAccount } from '../../hooks/useEmails';

// const PRESETS = {
//   gmail: { host: 'imap.gmail.com', port: 993, tls: true },
//   outlook: { host: 'imap-mail.outlook.com', port: 993, tls: true },
//   yahoo: { host: 'imap.mail.yahoo.com', port: 993, tls: true },
// };

// export default function AddAccountModal({ onClose }) {
//   const [form, setForm] = useState({
//     email: '',
//     password: '',
//     host: 'imap.gmail.com',
//     port: 993,
//     tls: true,
//   });
//   const [preset, setPreset] = useState('gmail');
//   const createAccount = useCreateImapAccount();

//   function applyPreset(p) {
//     setPreset(p);
//     setForm((f) => ({ ...f, ...PRESETS[p] }));
//   }

//   async function handleSubmit(e) {
//     e.preventDefault();
//     await createAccount.mutateAsync({ ...form, port: parseInt(form.port) });
//     onClose();
//   }

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
//       <div className="card w-full max-w-md p-6 mx-4">
//         <div className="flex items-center justify-between mb-5">
//           <h2 className="text-lg font-semibold text-white">Add IMAP Account</h2>
//           <button onClick={onClose} className="btn-ghost p-1">
//             <X size={18} />
//           </button>
//         </div>

//         {/* Provider presets */}
//         <div className="flex gap-2 mb-5">
//           {Object.keys(PRESETS).map((p) => (
//             <button
//               key={p}
//               onClick={() => applyPreset(p)}
//               className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
//                 preset === p
//                   ? 'bg-upwork-green text-white'
//                   : 'bg-gray-800 text-gray-400 hover:text-white'
//               }`}
//             >
//               {p}
//             </button>
//           ))}
//           <button
//             onClick={() => setPreset('custom')}
//             className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
//               preset === 'custom'
//                 ? 'bg-upwork-green text-white'
//                 : 'bg-gray-800 text-gray-400 hover:text-white'
//             }`}
//           >
//             Custom
//           </button>
//         </div>

//         <form onSubmit={handleSubmit} className="space-y-4">
//           <div>
//             <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
//             <input
//               className="input"
//               type="email"
//               value={form.email}
//               onChange={(e) => setForm({ ...form, email: e.target.value })}
//               placeholder="your@email.com"
//               required
//             />
//           </div>

//           <div>
//             <label className="block text-sm font-medium text-gray-300 mb-1">
//               App Password
//             </label>
//             <input
//               className="input"
//               type="password"
//               value={form.password}
//               onChange={(e) => setForm({ ...form, password: e.target.value })}
//               placeholder="Gmail App Password / IMAP password"
//               required
//             />
//             {preset === 'gmail' && (
//               <p className="text-xs text-gray-500 mt-1">
//                 Use a Gmail App Password — not your regular password.{' '}
//                 <a
//                   href="https://support.google.com/accounts/answer/185833"
//                   target="_blank"
//                   rel="noreferrer"
//                   className="text-upwork-green hover:underline"
//                 >
//                   Learn more
//                 </a>
//               </p>
//             )}
//           </div>

//           {preset === 'custom' && (
//             <>
//               <div>
//                 <label className="block text-sm font-medium text-gray-300 mb-1">IMAP Host</label>
//                 <input
//                   className="input"
//                   value={form.host}
//                   onChange={(e) => setForm({ ...form, host: e.target.value })}
//                   placeholder="imap.example.com"
//                   required
//                 />
//               </div>
//               <div className="flex gap-3">
//                 <div className="flex-1">
//                   <label className="block text-sm font-medium text-gray-300 mb-1">Port</label>
//                   <input
//                     className="input"
//                     type="number"
//                     value={form.port}
//                     onChange={(e) => setForm({ ...form, port: e.target.value })}
//                     required
//                   />
//                 </div>
//                 <div className="flex items-end pb-2">
//                   <label className="flex items-center gap-2 text-sm text-gray-300">
//                     <input
//                       type="checkbox"
//                       checked={form.tls}
//                       onChange={(e) => setForm({ ...form, tls: e.target.checked })}
//                       className="w-4 h-4"
//                     />
//                     TLS
//                   </label>
//                 </div>
//               </div>
//             </>
//           )}

//           <div className="flex gap-3 pt-2">
//             <button type="button" onClick={onClose} className="btn-secondary flex-1">
//               Cancel
//             </button>
//             <button
//               type="submit"
//               className="btn-primary flex-1"
//               disabled={createAccount.isPending}
//             >
//               {createAccount.isPending ? 'Adding…' : 'Add Account'}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }


import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useCreateImapAccount } from '../../hooks/useEmails';

const PRESETS = {
  gmail:   { host: 'imap.gmail.com',            port: 993, tls: true },
  outlook: { host: 'imap-mail.outlook.com',     port: 993, tls: true },
  yahoo:   { host: 'imap.mail.yahoo.com',       port: 993, tls: true },
};

export default function AddAccountModal({ onClose }) {
  const [form, setForm] = useState({
    email:    '',
    password: '',
    host:     'imap.gmail.com',
    port:     993,
    tls:      true,
  });
  const [preset, setPreset] = useState('gmail');
  const createAccount = useCreateImapAccount();

  function applyPreset(p) {
    setPreset(p);
    if (PRESETS[p]) setForm((f) => ({ ...f, ...PRESETS[p] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    await createAccount.mutateAsync({ ...form, port: parseInt(form.port) });
    onClose();
  }

  // ── Modal renders into document.body via a Portal ─────────────────────────
  // This escapes any parent transform/fixed/overflow context (like the sidebar
  // drawer) so the backdrop and modal always cover the full screen correctly.
  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="card w-full max-w-md p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-white">Add IMAP Account</h2>
          <button onClick={onClose} className="btn-ghost p-1 rounded-lg">
            <X size={18} />
          </button>
        </div>

        {/* Provider presets */}
        <div className="flex gap-2 mb-5 flex-wrap">
          {['gmail', 'outlook', 'yahoo', 'custom'].map((p) => (
            <button
              key={p}
              onClick={() => applyPreset(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
                preset === p
                  ? 'bg-upwork-green text-white'
                  : 'bg-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="your@email.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              App Password
            </label>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Gmail App Password / IMAP password"
              required
            />
            {preset === 'gmail' && (
              <p className="text-xs text-gray-500 mt-1">
                Use a Gmail App Password — not your regular password.{' '}
                <a
                  href="https://support.google.com/accounts/answer/185833"
                  target="_blank"
                  rel="noreferrer"
                  className="text-upwork-green hover:underline"
                >
                  Learn more
                </a>
              </p>
            )}
          </div>

          {preset === 'custom' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  IMAP Host
                </label>
                <input
                  className="input"
                  value={form.host}
                  onChange={(e) => setForm({ ...form, host: e.target.value })}
                  placeholder="imap.example.com"
                  required
                />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Port
                  </label>
                  <input
                    className="input"
                    type="number"
                    value={form.port}
                    onChange={(e) => setForm({ ...form, port: e.target.value })}
                    required
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.tls}
                      onChange={(e) => setForm({ ...form, tls: e.target.checked })}
                      className="w-4 h-4 accent-upwork-green"
                    />
                    TLS
                  </label>
                </div>
              </div>
            </>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={createAccount.isPending}
            >
              {createAccount.isPending ? 'Adding…' : 'Add Account'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body   // ← renders directly into <body>, outside all parent contexts
  );
}