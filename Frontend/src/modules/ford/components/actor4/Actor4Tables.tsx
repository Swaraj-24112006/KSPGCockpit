import React from 'react';
import {
  CheckSquare,
  Download,
  FileSpreadsheet,
  Mail,
  Square
} from 'lucide-react';
import { ContainmentNotice, FGProduct, MotherBox } from '../../types';
import { Badge, Button, Card, Checkbox, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor4ResultsTableProps {
  searchResults: FGProduct[];
  selectedSerials: string[];
  boxMap: Map<string, MotherBox>;
  onSelectAll: () => void;
  onToggleSelect: (serial: string) => void;
  onSelectEntireBox: (boxId?: string) => void;
  onExportCSV: () => void;
  onOpenContainmentModal: () => void;
}

export const Actor4ResultsTable: React.FC<Actor4ResultsTableProps> = ({
  searchResults,
  selectedSerials,
  boxMap,
  onSelectAll,
  onToggleSelect,
  onSelectEntireBox,
  onExportCSV,
  onOpenContainmentModal
}) => (
  <Card className="space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
      <h3 className="text-sm font-semibold text-ink">
        Traceability records ({searchResults.length} products found)
      </h3>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={selectedSerials.length === searchResults.length && searchResults.length > 0 ? CheckSquare : Square}
          onClick={onSelectAll}
          disabled={searchResults.length === 0}
        >
          {selectedSerials.length === searchResults.length && searchResults.length > 0
            ? 'Deselect all'
            : `Select all (${searchResults.length})`}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={FileSpreadsheet}
          onClick={onExportCSV}
          disabled={searchResults.length === 0}
          title="Export product serials, production date, and customer details as formatted CSV report"
        >
          {selectedSerials.length > 0
            ? `Export selected CSV (${selectedSerials.length})`
            : `Export batch CSV (${searchResults.length})`}
        </Button>

        <Button
          variant="danger"
          size="sm"
          icon={Mail}
          onClick={onOpenContainmentModal}
          disabled={selectedSerials.length === 0}
        >
          Send containment email ({selectedSerials.length})
        </Button>
      </div>
    </div>

    {searchResults.length === 0 ? (
      <EmptyState
        title="No matching finished goods found"
        body="Verify the FG QR serial code or adjust the production date range filter above."
      />
    ) : (
      <Table>
        <thead>
          <tr>
            <Th className="w-10 text-center">
              <Checkbox
                checked={selectedSerials.length === searchResults.length && searchResults.length > 0}
                onChange={onSelectAll}
                aria-label="Select all results"
              />
            </Th>
            <Th>FG QR serial number</Th>
            <Th>Product name &amp; part no</Th>
            <Th>Prod date</Th>
            <Th>Mother box ID</Th>
            <Th>Invoice number(s)</Th>
            <Th>Dispatched customer</Th>
            <Th className="text-center">Status</Th>
            <Th numeric>Batch action</Th>
          </tr>
        </thead>
        <tbody>
          {searchResults.map((item, idx) => {
            const isChecked = selectedSerials.includes(item.serialNumber);
            const parentBox = item.boxId ? boxMap.get(item.boxId) : null;
            const finalCustomer =
              parentBox?.finalCustomerName || parentBox?.initialRecipientName || 'In factory stock';
            const isSisterConcernDispatch = parentBox?.dispatchType === 'SISTER_CONCERN';
            const statusTone =
              item.status === 'PACKED'
                ? 'warn'
                : item.status === 'DISPATCHED_DIRECT'
                ? 'ok'
                : 'info';

            return (
              <Tr
                key={`${item.serialNumber}-${idx}`}
                status={item.isSuspected ? 'danger' : undefined}
                className={cx(isChecked && 'bg-danger-tint/30')}
              >
                <Td className="text-center">
                  <Checkbox
                    checked={isChecked}
                    onChange={() => onToggleSelect(item.serialNumber)}
                    aria-label={`Select ${item.serialNumber}`}
                  />
                </Td>
                <Td className="font-code font-semibold text-ink whitespace-nowrap">
                  <span>{item.serialNumber}</span>
                  {item.isSuspected && <Badge tone="danger" className="ml-1.5">Suspected</Badge>}
                </Td>
                <Td>
                  <div className="font-medium text-ink">{item.productName}</div>
                  <div className="text-xs font-code text-ink-muted">{item.partNumber}</div>
                </Td>
                <Td className="text-ink whitespace-nowrap">
                  {item.productionDate}
                  <div className="text-xs text-ink-muted">{item.productionShift}</div>
                </Td>
                <Td className="font-code text-brand-ink font-semibold whitespace-nowrap">
                  {item.boxId || 'Unboxed'}
                </Td>
                <Td className="font-code text-xs">
                  {parentBox?.factoryInvoiceNumber ? (
                    <div>
                      <span className="font-semibold text-ink">{parentBox.factoryInvoiceNumber}</span>
                      {isSisterConcernDispatch && parentBox?.sisterConcernInvoiceNumber && (
                        <div className="text-xs text-brand-ink font-medium">
                          SC: {parentBox.sisterConcernInvoiceNumber}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-ink-muted">None</span>
                  )}
                </Td>
                <Td>
                  <div className="font-medium text-ink">{finalCustomer}</div>
                  {isSisterConcernDispatch && (
                    <span className="text-xs text-ink-muted">
                      Via sister hub ({parentBox?.initialRecipientName})
                    </span>
                  )}
                </Td>
                <Td className="text-center">
                  <Badge tone={statusTone}>{item.status.replace(/_/g, ' ')}</Badge>
                </Td>
                <Td numeric>
                  {item.boxId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectEntireBox(item.boxId)}
                      title="Select all products packed in this same box"
                    >
                      Select box
                    </Button>
                  )}
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    )}
  </Card>
);

interface Actor4NoticesTableProps {
  containmentNotices: ContainmentNotice[];
  onExportNoticeCSV: (notice: ContainmentNotice) => void;
}

export const Actor4NoticesTable: React.FC<Actor4NoticesTableProps> = ({
  containmentNotices,
  onExportNoticeCSV
}) => {
  if (containmentNotices.length === 0) return null;

  return (
    <Card className="space-y-3">
      <h3 className="text-sm font-semibold text-ink">
        Customer containment notices sent ({containmentNotices.length})
      </h3>

      <Table>
        <thead>
          <tr>
            <Th>Notice #</Th>
            <Th>Customer consignee</Th>
            <Th className="text-center">Severity</Th>
            <Th>Defect description</Th>
            <Th className="text-center">Suspected serials</Th>
            <Th>Notice date</Th>
            <Th numeric>Audit action</Th>
          </tr>
        </thead>
        <tbody>
          {containmentNotices.map((n) => (
            <Tr key={n.id} status={n.severity === 'CRITICAL' ? 'danger' : 'warn'}>
              <Td className="font-code font-semibold text-ink whitespace-nowrap">{n.noticeNumber}</Td>
              <Td className="font-medium text-ink">{n.targetCustomerName}</Td>
              <Td className="text-center whitespace-nowrap">
                <Badge tone={n.severity === 'CRITICAL' ? 'danger' : 'warn'}>{n.severity}</Badge>
              </Td>
              <Td className="text-ink-muted max-w-xs truncate">{n.defectDescription}</Td>
              <Td className="text-center font-semibold text-danger-ink whitespace-nowrap tabular-nums">
                {n.suspectedSerialNumbers.length} units
              </Td>
              <Td className="text-ink-muted whitespace-nowrap">{n.issueDate}</Td>
              <Td numeric className="whitespace-nowrap">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Download}
                  onClick={() => onExportNoticeCSV(n)}
                  title="Export recall notice details as CSV"
                >
                  Export CSV
                </Button>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
};
