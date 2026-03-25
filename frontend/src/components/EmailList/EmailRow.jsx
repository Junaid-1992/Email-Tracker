import { formatDistanceToNow } from 'date-fns';
import { Paperclip } from 'lucide-react';

const TYPE_COLORS = {
  job: 'bg-blue-900/60 text-blue-300',
  interview: 'bg-purple-900/60 text-purple-300',
  payment: 'bg-green-900/60 text-green-300',
  message: 'bg-gray-700 text-gray-300',
  other: 'bg-gray-700 text-gray-400',
};

export default function EmailRow({ email, isSelected, onClick }) {
  const dateStr = email.date
    ? formatDistanceToNow(new Date(email.date), { addSuffix: true })
    : '';

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 transition-colors hover:bg-gray-800/60 ${
        isSelected ? 'bg-gray-800 border-l-2 border-upwork-green' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Unread dot */}
        <div className="mt-1.5 shrink-0">
          {!email.isRead ? (
            <div className="w-2 h-2 rounded-full bg-upwork-green" />
          ) : (
            <div className="w-2 h-2" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* From + date row */}
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <p className={`text-sm truncate ${!email.isRead ? 'font-semibold text-white' : 'text-gray-300'}`}>
              {email.from}
            </p>
            <span className="text-xs text-gray-500 shrink-0">{dateStr}</span>
          </div>

          {/* Subject */}
          <p className={`text-sm truncate ${!email.isRead ? 'text-white' : 'text-gray-400'}`}>
            {email.subject}
          </p>

          {/* Tags row */}
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {email.type && email.type !== 'other' && (
              <span className={`badge ${TYPE_COLORS[email.type]} capitalize`}>
                {email.type}
              </span>
            )}
            {email.tags?.map((tag) => (
              <span key={tag} className="badge bg-gray-700 text-gray-300">
                {tag}
              </span>
            ))}
            {email.attachments?.length > 0 && (
              <Paperclip size={11} className="text-gray-500 ml-auto" />
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
