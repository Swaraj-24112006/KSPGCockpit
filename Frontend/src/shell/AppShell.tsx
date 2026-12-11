import { useState, type ReactNode } from 'react';
import { useSfc } from './SfcContext';
import Header from './Header';
import Sidebar from './Sidebar';

export default function AppShell({
  onAccessDenied,
  children,
}: {
  onAccessDenied: (moduleName: string) => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const sfc = useSfc();

  return (
    <div className="min-h-screen bg-canvas text-ink flex">
      <Sidebar
        openRedflagsCount={sfc.openRedflagsCount}
        draftsCount={sfc.drafts.length}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onAccessDenied={onAccessDenied}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Header
          persona={sfc.persona}
          onPersonaChange={sfc.setPersona}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 pb-16 print:hidden">{children}</main>
      </div>
    </div>
  );
}
