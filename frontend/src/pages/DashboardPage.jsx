import { useState, useCallback } from 'react';
import Sidebar from '../components/Dashboard/Sidebar';
import EmailList from '../components/EmailList/EmailList';
import EmailViewer from '../components/EmailViewer/EmailViewer';

/**
 * Mobile layout (< lg):
 *   - Sidebar: slides in as a drawer over the screen (hamburger toggle)
 *   - Email list: full width
 *   - Email viewer: slides in full-screen when an email is selected
 *
 * Desktop layout (>= lg):
 *   - Sidebar (fixed 256px) | Email list (320px) | Viewer (flex-1) — all visible
 */
export default function DashboardPage() {
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedEmailId, setSelectedEmailId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelectAccount = useCallback((id) => {
    setSelectedAccountId(id);
    setSelectedEmailId(null);
    setSidebarOpen(false); // close drawer on selection
  }, []);

  const handleSelectEmail = useCallback((id) => {
    setSelectedEmailId(id);
  }, []);

  const handleDeleted = useCallback(() => {
    setSelectedEmailId(null);
  }, []);

  const handleBackToList = useCallback(() => {
    setSelectedEmailId(null);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950">

      {/* ── Mobile sidebar backdrop ─────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      {/* Desktop: static column. Mobile: absolute drawer sliding in from left */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0 lg:z-auto lg:flex lg:flex-shrink-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <Sidebar
          selectedAccountId={selectedAccountId}
          onSelectAccount={handleSelectAccount}
        />
      </div>

      {/* ── Main content area ────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden min-w-0">

        {/* Email list — full width on mobile, fixed 320px on desktop */}
        {/* Hidden on mobile when an email is open */}
        <div
          className={`
            flex flex-col flex-1 lg:flex-none lg:w-80 border-r border-gray-800 overflow-hidden
            ${selectedEmailId ? 'hidden lg:flex' : 'flex'}
          `}
        >
          <EmailList
            accountId={selectedAccountId}
            selectedEmailId={selectedEmailId}
            onSelectEmail={handleSelectEmail}
            onOpenSidebar={() => setSidebarOpen(true)}
          />
        </div>

        {/* Email viewer — hidden on mobile until email selected, then full screen */}
        <div
          className={`
            flex flex-col flex-1 overflow-hidden min-w-0
            ${selectedEmailId ? 'flex' : 'hidden lg:flex'}
          `}
        >
          <EmailViewer
            emailId={selectedEmailId}
            onDeleted={handleDeleted}
            onBack={handleBackToList}
          />
        </div>
      </div>
    </div>
  );
}