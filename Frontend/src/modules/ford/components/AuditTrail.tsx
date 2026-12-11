import React, { useState, useMemo } from 'react';
import { useTraceability } from '../context/TraceabilityContext';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  ShieldCheck,
  Clock,
  User
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Stat,
  Table,
  TableEmpty,
  Td,
  Th,
  Tr
} from '../../../ui';
import { exportAuditLogsCsv, getActionBadge, getStatusAfterTone } from './audit/auditHelpers';

type SortField = 'timestamp' | 'actionTitle' | 'actor' | 'entityId' | 'stageName' | 'statusAfter';
type SortDirection = 'asc' | 'desc';

export const AuditTrail: React.FC = () => {
  const { auditLogs } = useTraceability();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedStage, setSelectedStage] = useState<string>('ALL');
  const [selectedActionType, setSelectedActionType] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('timestamp');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const processedLogs = useMemo(() => {
    let list = [...auditLogs];
    if (selectedStage !== 'ALL') list = list.filter((l) => l.stage === selectedStage);
    if (selectedActionType !== 'ALL') list = list.filter((l) => l.actionType === selectedActionType);

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (l) =>
          l.entityId.toLowerCase().includes(q) ||
          l.actionTitle.toLowerCase().includes(q) ||
          l.actor.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.statusAfter.toLowerCase().includes(q) ||
          (l.location && l.location.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => {
      const valA = (a[sortField] || '').toString().toLowerCase();
      const valB = (b[sortField] || '').toString().toLowerCase();
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [auditLogs, selectedStage, selectedActionType, searchTerm, sortField, sortDirection]);

  const stats = useMemo(() => ({
    total: auditLogs.length,
    packaging: auditLogs.filter((l) => l.stage === 'STATION_1_PACKAGING').length,
    factoryDispatch: auditLogs.filter((l) => l.stage === 'STATION_2_FACTORY_DISPATCH').length,
    sisterConcern: auditLogs.filter((l) => l.stage === 'STATION_3_SISTER_CONCERN').length,
    qaRecall: auditLogs.filter((l) => l.stage === 'STATION_4_QA_RECALL').length
  }), [auditLogs]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 text-ink-faint" />;
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-brand" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-brand" />
    );
  };

  return (
    <div className="space-y-4">
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-semibold text-ink">
              IATF 16949 / ISO 9001 system audit trail
            </h4>
            <Badge tone="ok" dot>Compliant</Badge>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Download}
          onClick={() => exportAuditLogsCsv(processedLogs)}
        >
          Export audit log (CSV)
        </Button>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Stat label="Total logged events" value={stats.total} />
        <Stat label="Packaging events" value={stats.packaging} tone="ok" />
        <Stat label="Factory dispatches" value={stats.factoryDispatch} />
        <Stat label="Sister concern events" value={stats.sisterConcern} tone="warn" />
        <Stat label="QA containments" value={stats.qaRecall} tone={stats.qaRecall > 0 ? 'danger' : 'neutral'} className="col-span-2 sm:col-span-1" />
      </div>

      <Card className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-sunken">
        <div className="flex-1">
          <Input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by box ID, invoice #, user, description, or status..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="w-auto min-w-[180px]"
          >
            <option value="ALL">All stations / stages</option>
            <option value="STATION_1_PACKAGING">Station 1: Packaging</option>
            <option value="STATION_2_FACTORY_DISPATCH">Station 2: Factory dispatch</option>
            <option value="STATION_3_SISTER_CONCERN">Station 3: Sister concern</option>
            <option value="STATION_4_QA_RECALL">Station 4: QA containment</option>
            <option value="MASTER_DATA">Master data</option>
          </Select>

          <Select
            value={selectedActionType}
            onChange={(e) => setSelectedActionType(e.target.value)}
            className="w-auto min-w-[190px]"
          >
            <option value="ALL">All action types</option>
            <option value="BOX_PACKED">Mother box packaged</option>
            <option value="ITEM_SCANNED">Finished good item scanned</option>
            <option value="FACTORY_DISPATCH_DIRECT">Factory direct sale</option>
            <option value="FACTORY_DISPATCH_INTERCOMPANY">Factory intercompany dispatch</option>
            <option value="SISTER_CONCERN_RECEIVED">Sister concern intake scan</option>
            <option value="SISTER_CONCERN_DISPATCH">Sister concern outbound OEM</option>
            <option value="QA_CONTAINMENT_ISSUED">QA containment notice</option>
            <option value="PRODUCT_CREATED">Product master added</option>
            <option value="CUSTOMER_CREATED">Customer master added</option>
          </Select>

          {(searchTerm || selectedStage !== 'ALL' || selectedActionType !== 'ALL') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm('');
                setSelectedStage('ALL');
                setSelectedActionType('ALL');
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </Card>

      <div className="max-h-[480px] overflow-y-auto rounded-lg border border-line">
        <Table>
          <thead>
            <tr>
              <Th onClick={() => handleSort('timestamp')} className="cursor-pointer select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span>Timestamp</span>
                  <SortIcon field="timestamp" />
                </span>
              </Th>
              <Th onClick={() => handleSort('actionTitle')} className="cursor-pointer select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span>Event action</span>
                  <SortIcon field="actionTitle" />
                </span>
              </Th>
              <Th onClick={() => handleSort('stageName')} className="cursor-pointer select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span>Station / stage</span>
                  <SortIcon field="stageName" />
                </span>
              </Th>
              <Th onClick={() => handleSort('entityId')} className="cursor-pointer select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span>Reference ID</span>
                  <SortIcon field="entityId" />
                </span>
              </Th>
              <Th>Description &amp; details</Th>
              <Th onClick={() => handleSort('statusAfter')} className="cursor-pointer select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span>Status transition</span>
                  <SortIcon field="statusAfter" />
                </span>
              </Th>
              <Th onClick={() => handleSort('actor')} className="cursor-pointer select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span>Operator / user</span>
                  <SortIcon field="actor" />
                </span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {processedLogs.length === 0 ? (
              <TableEmpty colSpan={7}>
                <EmptyState
                  title="No audit log records match the current filters"
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSearchTerm('');
                        setSelectedStage('ALL');
                        setSelectedActionType('ALL');
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              </TableEmpty>
            ) : (
              processedLogs.map((log) => {
                const badge = getActionBadge(log.actionType);
                const statusTone = getStatusAfterTone(log.statusAfter);
                return (
                  <Tr key={log.id} status={statusTone === 'danger' ? 'danger' : undefined}>
                    <Td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-code text-ink-muted text-xs">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{log.timestamp}</span>
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Badge tone={badge.tone}>
                        {badge.icon}
                        <span>{log.actionTitle}</span>
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-muted text-xs">{log.stageName}</Td>
                    <Td className="whitespace-nowrap">
                      <span className="font-code font-semibold text-ink text-xs bg-sunken px-2 py-0.5 rounded-sm border border-line">
                        {log.entityId}
                      </span>
                    </Td>
                    <Td className="max-w-sm">
                      <p className="text-xs text-ink leading-snug">{log.description}</p>
                      {log.location && (
                        <span className="text-xs text-ink-muted block mt-0.5">{log.location}</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Badge tone={statusTone}>{log.statusAfter}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-ink text-xs">
                        <User className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                        <span className="truncate max-w-[130px]">{log.actor}</span>
                      </span>
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>
      </div>

      <div className="px-3 py-2 bg-sunken border border-line rounded-md flex flex-wrap items-center justify-between text-xs text-ink-muted gap-2">
        <span>
          Showing <strong className="font-semibold text-ink">{processedLogs.length}</strong> of{' '}
          <strong className="font-semibold text-ink">{auditLogs.length}</strong> recorded events
        </span>
        <span className="font-code text-xs">Takwe-IN · v2.4</span>
      </div>
    </div>
  );
};
