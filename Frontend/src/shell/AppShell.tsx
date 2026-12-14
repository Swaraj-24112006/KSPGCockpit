import { useState, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import { Button } from '../ui';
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
        myKaizensCount={sfc.myKaizens.length}
        ppsrDraftsCount={sfc.ppsrDrafts.length}
        ppsrSubmittedCount={sfc.ppsrMySubmitted.length}
        ppsrPendingClosureCount={sfc.ppsrReports.filter((r) => r.committeeDecision === 'Approved' && r.status !== 'Closed').length}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onAccessDenied={onAccessDenied}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Header />
        <div className="md:hidden px-4 pt-2 print:hidden">
          <Button variant="secondary" size="sm" icon={Menu} onClick={() => setMobileOpen(true)}>
            Menu
          </Button>
        </div>
        <main className="flex-1 pb-16 print:hidden">{children}</main>
      </div>
    </div>
  );
}
