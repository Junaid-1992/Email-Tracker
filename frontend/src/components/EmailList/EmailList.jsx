import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Filter, RefreshCw, Menu, X } from 'lucide-react';
import { useEmails } from '../../hooks/useEmails';
import EmailRow from './EmailRow';

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'job', label: '💼 Jobs' },
  { value: 'interview', label: '🤝 Interviews' },
  { value: 'payment', label: '💰 Payments' },
  { value: 'message', label: '💬 Messages' },
  { value: 'other', label: '📂 Other' },
];

export default function EmailList({ accountId, selectedEmailId, onSelectEmail, onOpenSidebar }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [isRead, setIsRead] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const loadMoreRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const filters = {
    ...(accountId && { accountId }),
    ...(type && { type }),
    ...(isRead !== '' && { isRead }),
    ...(debouncedSearch && { search: debouncedSearch }),
  };

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useEmails(filters);

  const emails = data?.pages?.flatMap((p) => p.emails) ?? [];
  const total = data?.pages?.[0]?.pagination?.total ?? 0;

  const handleObserver = useCallback(
    (entries) => {
      const [entry] = entries;
      if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage]
  );

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(handleObserver, { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [handleObserver]);

  const hasActiveFilters = type || isRead;

  return (
    <div className="flex flex-col h-full bg-gray-950">

      {/* ── Top bar ───────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 border-b border-gray-800">

        {/* Row 1: hamburger + search + actions */}
        <div className="flex items-center gap-2 p-3">
          {/* Hamburger — mobile only */}
          <button
            onClick={onOpenSidebar}
            className="lg:hidden flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>

          {/* Search */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
            <input
              className="input pl-9 py-2 text-sm w-full"
              placeholder="Search emails…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex-shrink-0 p-2 rounded-lg transition-colors ${
              showFilters || hasActiveFilters
                ? 'bg-upwork-green text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
            aria-label="Toggle filters"
          >
            <Filter size={15} />
          </button>

          {/* Refresh */}
          <button
            onClick={() => refetch()}
            className="flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            aria-label="Refresh"
          >
            <RefreshCw size={15} />
          </button>
        </div>

        {/* Row 2: filter dropdowns (collapsible) */}
        {showFilters && (
          <div className="flex gap-2 px-3 pb-3">
            <select
              className="input py-1.5 text-xs flex-1"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <select
              className="input py-1.5 text-xs flex-1"
              value={isRead}
              onChange={(e) => setIsRead(e.target.value)}
            >
              <option value="">All</option>
              <option value="false">Unread</option>
              <option value="true">Read</option>
            </select>
            {hasActiveFilters && (
              <button
                onClick={() => { setType(''); setIsRead(''); }}
                className="text-xs text-upwork-green hover:underline whitespace-nowrap px-1"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Row 3: count */}
        <div className="px-4 pb-2">
          <p className="text-xs text-gray-500">
            {isLoading ? 'Loading…' : `${total.toLocaleString()} email${total !== 1 ? 's' : ''}`}
          </p>
        </div>
      </div>

      {/* ── Email list ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-800/50">
        {isLoading && (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <div className="w-5 h-5 border-2 border-upwork-green border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-gray-500">Loading emails…</p>
          </div>
        )}

        {!isLoading && emails.length === 0 && (
          <div className="flex flex-col items-center justify-center h-32 text-gray-500 gap-1">
            <p className="text-sm">No emails found</p>
            {(search || type || isRead) && (
              <button
                onClick={() => { setSearch(''); setType(''); setIsRead(''); }}
                className="text-xs text-upwork-green hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}

        {emails.map((email) => (
          <EmailRow
            key={email._id}
            email={email}
            isSelected={email._id === selectedEmailId}
            onClick={() => onSelectEmail(email._id)}
          />
        ))}

        <div ref={loadMoreRef} className="h-4" />
        {isFetchingNextPage && (
          <div className="flex justify-center py-4">
            <div className="w-4 h-4 border-2 border-upwork-green border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}