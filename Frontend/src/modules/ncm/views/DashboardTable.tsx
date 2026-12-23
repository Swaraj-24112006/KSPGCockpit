import React from 'react';
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  Table,
  TableEmpty,
  Td,
  Th,
  Tr,
} from '../../../ui';
import { NCM_STATUS_META, SEVERITY_TONE } from '../components/theme';
import type { NcmItemDto } from '../types';

interface DashboardTableProps {
  filteredItems: NcmItemDto[];
  selectedIds: number[];
  toggleSelect: (id: number) => void;
  toggleSelectAll: () => void;
  openActionRoute: (item: NcmItemDto) => void;
  onEscalate?: (item: NcmItemDto) => Promise<void>;
  showSelection?: boolean;
}

export const DashboardTable: React.FC<DashboardTableProps> = ({
  filteredItems,
  selectedIds,
  toggleSelect,
  toggleSelectAll,
  openActionRoute,
  onEscalate,
  showSelection = true,
}) => (
  <Table>
    <thead>
      <tr>
        {showSelection && (
          <Th className="w-10">
            <Checkbox
              aria-label="Select all visible NCRs"
              checked={
                filteredItems.length > 0 &&
                selectedIds.length === filteredItems.length
              }
              onChange={toggleSelectAll}
            />
          </Th>
        )}
        <Th>NCR #</Th>
        <Th>Serial / Part</Th>
        <Th>Line / Bay</Th>
        <Th>Severity</Th>
        <Th>Status</Th>
        <Th numeric>Ageing (h)</Th>
        <Th className="text-right">Actions</Th>
      </tr>
    </thead>
    <tbody>
      {filteredItems.map((item) => {
        const stMeta = NCM_STATUS_META[item.status];
        const rowStatus =
          item.urgent_escalated || item.severity === 'Critical'
            ? 'danger'
            : item.status === 'qa_approved' ||
                item.status === 'cleared_and_issued'
              ? 'ok'
              : item.severity === 'Major' ||
                  item.status === 'pending_qa_signoff'
                ? 'warn'
                : undefined;

        return (
          <Tr key={item.id} status={rowStatus}>
            {showSelection && (
              <Td>
                <Checkbox
                  aria-label={`Select ${item.ncr_number}`}
                  checked={selectedIds.includes(item.id)}
                  onChange={() => toggleSelect(item.id)}
                />
              </Td>
            )}
            <Td>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => openActionRoute(item)}
                  className="font-code text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
                >
                  {item.ncr_number}
                </button>
                {item.urgent_escalated && <Badge tone="danger">Urgent</Badge>}
              </div>
            </Td>
            <Td>
              <div className="font-code text-xs font-semibold text-ink">
                {item.serial_number}
              </div>
              <div className="text-xs text-ink-muted">
                {item.part_number} · {item.part_name}
              </div>
            </Td>
            <Td>
              <div className="text-xs font-medium text-ink">{item.line_id}</div>
              <div className="text-xs text-ink-muted">
                {item.quarantine_location}
              </div>
            </Td>
            <Td>
              <Badge tone={SEVERITY_TONE[item.severity]}>{item.severity}</Badge>
            </Td>
            <Td>
              <Badge tone={stMeta.tone} dot={stMeta.dot}>
                {stMeta.label}
              </Badge>
            </Td>
            <Td numeric>
              <span className="font-code text-xs text-ink">
                {item.ageing_hours.toFixed(1)}h
              </span>
            </Td>
            <Td className="text-right">
              <div className="inline-flex items-center justify-end gap-1.5">
                {onEscalate &&
                  item.status !== 'cleared_and_issued' &&
                  item.status !== 'qa_rejected' &&
                  !item.urgent_escalated && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void onEscalate(item)}
                    >
                      Escalate
                    </Button>
                  )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openActionRoute(item)}
                >
                  Open
                </Button>
              </div>
            </Td>
          </Tr>
        );
      })}

      {filteredItems.length === 0 && (
        <TableEmpty colSpan={showSelection ? 8 : 7}>
          <EmptyState
            title="No quarantine items match the current filter"
            body="Adjust your search query, line selection, or status filter."
          />
        </TableEmpty>
      )}
    </tbody>
  </Table>
);
