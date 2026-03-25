import { useEffect, useState, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { format } from 'date-fns';
import {
  Mail, Paperclip, Trash2, Tag, Send, CheckCheck,
  Circle, Download, X, ArrowLeft, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useEmail, useMarkRead, useDeleteEmail, useUpdateTags } from '../../hooks/useEmails';
import { emailApi } from '../../services/api';
import ComposeModal from './ComposeModal';

const TYPE_COLORS = {
  job: 'bg-blue-900/60 text-blue-300',
  interview: 'bg-purple-900/60 text-purple-300',
  payment: 'bg-green-900/60 text-green-300',
  message: 'bg-gray-700 text-gray-300',
  other: 'bg-gray-700 text-gray-400',
};

/**
 * Detect the effective background color declared in the HTML email.
 * Returns 'white' | 'dark' | 'none'
 */
function detectEmailBg(html) {
  if (!html) return 'none';

  // Look for explicit background-color: white / #fff / #ffffff / rgb(255,255,255)
  const whitePattern =
    /background(?:-color)?\s*:\s*(white|#fff(?:fff)?|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))/i;

  // Look for explicit dark backgrounds
  const darkPattern =
    /background(?:-color)?\s*:\s*(#(?:0{3,6}|1[a-f0-9]{5}|2[a-f0-9]{5})|rgb\(\s*(?:[0-5]?\d)\s*,)/i;

  if (whitePattern.test(html)) return 'white';
  if (darkPattern.test(html)) return 'dark';
  return 'none'; // no explicit bg declared
}

/**
 * Build a CSS override string to inject before the sanitized HTML.
 * - no bg declared  → white background, dark text (emails assume light)
 * - white bg        → keep white bg, ensure dark text
 * - dark bg         → keep as-is (email already styled for dark)
 */
function buildBgOverride(bgType) {
  if (bgType === 'dark') return ''; // don't touch it

  // For both 'white' and 'none' we want a white canvas with dark text
  return `
    <style>
      html, body, [style*="background"] {
        background-color: #ffffff !important;
        color: #111111 !important;
      }
      a { color: #14a800 !important; }
      /* Preserve inline background colors on table cells / divs that 
         are intentional (e.g. colored header bands) */
    </style>
  `;
}

export default function EmailViewer({ emailId, onDeleted, onBack }) {
  const { data: email, isLoading } = useEmail(emailId);
  const markRead = useMarkRead();
  const deleteEmail = useDeleteEmail();
  const updateTags = useUpdateTags();
  const [showCompose, setShowCompose] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [viewMode, setViewMode] = useState('html');
  const [headerExpanded, setHeaderExpanded] = useState(false);

  useEffect(() => {
    if (email && !email.isRead) {
      markRead.mutate({ id: email._id, isRead: true });
    }
    setHeaderExpanded(false);
  }, [email?._id]);

  // Detect bg once per email load
  const bgType = useMemo(() => detectEmailBg(email?.html), [email?.html]);

  // Sanitize + inject bg override
  const safeHtml = useMemo(() => {
    if (!email?.html) return null;
    const override = buildBgOverride(bgType);
    const sanitized = DOMPurify.sanitize(override + email.html, {
      ALLOWED_TAGS: [
        'p', 'br', 'b', 'strong', 'i', 'em', 'u', 'a', 'ul', 'ol', 'li',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'table', 'thead', 'tbody', 'tr', 'td', 'th',
        'img', 'div', 'span', 'blockquote', 'hr', 'pre', 'code',
        'style',
      ],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'style', 'class', 'target', 'width', 'height', 'bgcolor', 'align', 'valign', 'cellpadding', 'cellspacing', 'border'],
      FORCE_BODY: true,
    });
    return sanitized;
  }, [email?.html, bgType]);

  // Wrapper styles for the HTML frame
  const frameStyle = useMemo(() => {
    if (bgType === 'dark') {
      return { background: 'transparent' };
    }
    // white or none → render on a white card so the email looks correct
    return {
      background: '#ffffff',
      borderRadius: '8px',
      padding: '8px',
    };
  }, [bgType]);

  async function handleDelete() {
    if (!confirm('Delete this email?')) return;
    await deleteEmail.mutateAsync(email._id);
    onDeleted();
  }

  function handleAddTag(e) {
    e.preventDefault();
    if (!tagInput.trim()) return;
    const newTags = [...new Set([...(email.tags || []), tagInput.trim()])];
    updateTags.mutate({ id: email._id, tags: newTags });
    setTagInput('');
    setShowTagInput(false);
  }

  function handleRemoveTag(tag) {
    const newTags = email.tags.filter((t) => t !== tag);
    updateTags.mutate({ id: email._id, tags: newTags });
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (!emailId) {
    return (
      <div className="flex-1 hidden lg:flex flex-col items-center justify-center text-gray-700 bg-gray-950">
        <Mail size={56} strokeWidth={1} />
        <p className="mt-3 text-sm text-gray-500">Select an email to read</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 gap-2">
        <div className="w-6 h-6 border-2 border-upwork-green border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    );
  }

  if (!email) return null;

  return (
    <div className="flex-1 flex flex-col h-full bg-gray-950 overflow-hidden">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 border-b border-gray-800">

        {/* Top bar */}
        <div className="flex items-start gap-2 p-3 sm:p-4">
          <button
            onClick={onBack}
            className="lg:hidden flex-shrink-0 mt-0.5 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Back to list"
          >
            <ArrowLeft size={18} />
          </button>

          <h2 className="flex-1 text-base sm:text-lg font-semibold text-white leading-snug min-w-0 pr-1">
            {email.subject}
          </h2>

          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              onClick={() => markRead.mutate({ id: email._id, isRead: !email.isRead })}
              className="btn-ghost p-1.5"
              title={email.isRead ? 'Mark unread' : 'Mark read'}
            >
              {email.isRead ? <Circle size={15} /> : <CheckCheck size={15} />}
            </button>
            <button onClick={() => setShowCompose(true)} className="btn-ghost p-1.5" title="Reply">
              <Send size={15} />
            </button>
            <button
              onClick={() => setShowTagInput(true)}
              className="btn-ghost p-1.5 hidden sm:flex"
              title="Add tag"
            >
              <Tag size={15} />
            </button>
            <button
              onClick={handleDelete}
              className="btn-ghost p-1.5 text-red-400 hover:text-red-300"
              title="Delete"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Meta */}
        <div className="px-3 sm:px-4 pb-3">
          <button
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 lg:hidden mb-2"
            onClick={() => setHeaderExpanded(!headerExpanded)}
          >
            {headerExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {headerExpanded ? 'Hide details' : 'Show details'}
          </button>

          <div className={`space-y-1 ${headerExpanded ? 'block' : 'hidden lg:block'}`}>
            <p className="text-xs sm:text-sm text-gray-400">
              <span className="text-gray-500">From: </span>
              <span className="break-all">{email.from}</span>
            </p>
            <p className="text-xs sm:text-sm text-gray-400">
              <span className="text-gray-500">To: </span>
              <span className="break-all">{email.to}</span>
            </p>
            <p className="text-xs sm:text-sm text-gray-400">
              <span className="text-gray-500">Date: </span>
              {format(new Date(email.date), 'MMM d, yyyy h:mm a')}
            </p>
          </div>

          {/* Tags + type */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {email.type && (
              <span className={`badge ${TYPE_COLORS[email.type]} capitalize`}>
                {email.type}
              </span>
            )}
            {email.tags?.map((tag) => (
              <span key={tag} className="badge bg-gray-700 text-gray-300 flex items-center gap-1">
                {tag}
                <button onClick={() => handleRemoveTag(tag)} className="hover:text-white">
                  <X size={10} />
                </button>
              </span>
            ))}
            <button
              onClick={() => setShowTagInput(true)}
              className="sm:hidden badge bg-gray-800 text-gray-500 hover:text-white"
            >
              <Tag size={10} className="mr-0.5" /> tag
            </button>
            {showTagInput && (
              <form onSubmit={handleAddTag} className="flex gap-1">
                <input
                  autoFocus
                  className="input py-0.5 px-2 text-xs w-24 sm:w-28"
                  placeholder="New tag…"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onBlur={() => !tagInput && setShowTagInput(false)}
                />
                <button type="submit" className="btn-primary py-0.5 px-2 text-xs">Add</button>
              </form>
            )}
          </div>
        </div>

        {/* View mode toggle */}
        {email.html && email.text && (
          <div className="flex gap-1 px-3 sm:px-4 pb-2">
            {['html', 'text'].map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  viewMode === m ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Email body ─────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4">
        {viewMode === 'html' && safeHtml ? (
          <div style={frameStyle}>
            <div
              className="max-w-full overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          </div>
        ) : (
          <pre className="whitespace-pre-wrap text-sm text-gray-300 font-mono leading-relaxed break-words">
            {email.text || '(no content)'}
          </pre>
        )}
      </div>

      {/* ── Attachments ────────────────────────────────────────────────────── */}
      {email.attachments?.length > 0 && (
        <div className="flex-shrink-0 border-t border-gray-800 p-3 sm:p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Paperclip size={12} />
            {email.attachments.length} Attachment{email.attachments.length !== 1 ? 's' : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            {email.attachments.map((att, i) => (
              <a
                key={i}
                href={emailApi.getAttachmentUrl(email._id, i)}
                download={att.filename}
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 transition-colors max-w-full"
              >
                <Download size={13} className="flex-shrink-0" />
                <span className="truncate">{att.filename}</span>
                {att.size > 0 && (
                  <span className="text-xs text-gray-500 flex-shrink-0">
                    {att.size < 1024 ? `${att.size}B`
                      : att.size < 1048576 ? `${(att.size / 1024).toFixed(0)}KB`
                      : `${(att.size / 1048576).toFixed(1)}MB`}
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>
      )}

      {showCompose && (
        <ComposeModal replyTo={email} onClose={() => setShowCompose(false)} />
      )}
    </div>
  );
}