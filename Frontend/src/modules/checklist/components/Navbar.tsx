import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Factory,
  Smartphone,
  LayoutDashboard,
  Clock,
  MapPin,
  UserCheck,
  Activity,
  Wrench,
  Lock,
} from 'lucide-react';
import { Badge, Button } from '../../../ui';
import { ShiftName } from '../types';
import { getCurrentShift, formatTimestamp } from '../utils/geolocation';

interface NavbarProps {
  currentView: 'dashboard' | 'operator' | 'admin' | 'master';
  onViewChange: (view: 'dashboard' | 'operator' | 'admin' | 'master') => void;
  selectedMinifactoryId: string;
  onMinifactoryChange: (id: string) => void;
  minifactories: Array<{ id: string; name: string }>;
  gpsStatus: { latitude: number; longitude: number; isWithinGeofence: boolean };
  backendStatus?: 'connected' | 'disconnected' | 'checking';
  userRole?: string;
  isOperator?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onViewChange,
  selectedMinifactoryId,
  onMinifactoryChange,
  minifactories,
  gpsStatus,
  backendStatus = 'checking',
  isOperator = false,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');
  const [currentShift, setCurrentShift] = useState<ShiftName>(getCurrentShift());

  useEffect(() => {
    const update = () => {
      setTimeStr(formatTimestamp(new Date()));
      setCurrentShift(getCurrentShift());
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <nav data-theme="control-room" className="sticky top-12 z-30 bg-canvas text-ink border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between min-h-14 py-2 gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink border border-line flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-semibold text-ink text-sm sm:text-base">
              TPM Smart Verify
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-1 bg-canvas p-1 rounded-lg border border-line">
            {minifactories.map((mf) => (
              <Button
                key={mf.id}
                type="button"
                size="sm"
                variant={selectedMinifactoryId === mf.id ? 'secondary' : 'ghost'}
                icon={Factory}
                onClick={() => onMinifactoryChange(mf.id)}
              >
                {mf.id}
              </Button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs border-l border-r border-line px-3">
            <Badge tone="warn">
              <Clock className="w-3.5 h-3.5" />
              <span>{currentShift.split(' ')[0]} ({currentShift.split('(')[1].replace(')', '')})</span>
            </Badge>
            <span className="text-ink-muted tabular-nums hidden xl:inline">
              {timeStr.slice(11)}
            </span>
            <Badge tone={gpsStatus.isWithinGeofence ? 'ok' : 'warn'}>
              <MapPin className="w-3 h-3 shrink-0" />
              <span>GPS locked</span>
            </Badge>
            <Badge
              tone={
                backendStatus === 'connected'
                  ? 'ok'
                  : backendStatus === 'checking'
                    ? 'neutral'
                    : 'danger'
              }
            >
              <Activity className="w-3 h-3 shrink-0" />
              <span>
                {backendStatus === 'connected' ? 'API online' : backendStatus === 'checking' ? 'API...' : 'Offline'}
              </span>
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-canvas p-1 rounded-lg border border-line gap-1">
              {!isOperator && (
                <Button
                  type="button"
                  size="sm"
                  variant={currentView === 'master' ? 'secondary' : 'ghost'}
                  icon={Wrench}
                  onClick={() => onViewChange('master')}
                >
                  <span className="hidden sm:inline">Master portal</span>
                  <span className="sm:hidden">Master</span>
                </Button>
              )}

              {!isOperator && (
                <Button
                  type="button"
                  size="sm"
                  variant={currentView === 'dashboard' ? 'secondary' : 'ghost'}
                  icon={LayoutDashboard}
                  onClick={() => onViewChange('dashboard')}
                >
                  <span className="hidden sm:inline">Plant dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant={currentView === 'operator' ? 'secondary' : 'ghost'}
                icon={Smartphone}
                onClick={() => onViewChange('operator')}
              >
                Fill checklist
              </Button>

              {!isOperator && (
                <Button
                  type="button"
                  size="sm"
                  variant={currentView === 'admin' ? 'secondary' : 'ghost'}
                  icon={UserCheck}
                  onClick={() => onViewChange('admin')}
                >
                  <span className="hidden sm:inline">Coordinator portal</span>
                  <span className="sm:hidden">Admin</span>
                </Button>
              )}
            </div>

            {isOperator && (
              <Badge tone="warn">
                <Lock className="w-3 h-3" />
                <span>Operator mode</span>
              </Badge>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
