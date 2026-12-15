import React from 'react';
import { ArrowDownLeft, Factory, Lock, Trash2, Truck } from 'lucide-react';
import { Badge, Button, EmptyState, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { MB51TransactionItem } from '../../types';

interface MB51TableProps {
  filteredList: MB51TransactionItem[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectAllCheckboxRef: React.RefObject<HTMLInputElement | null>;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  isTxReadOnly: (tx: MB51TransactionItem) => boolean;
  canUpload: boolean;
  onDelete: (id: string) => void;
}

export const MB51Table: React.FC<MB51TableProps> = ({
  filteredList,
  searchTerm,
  setSearchTerm,
  selectAllCheckboxRef,
  isAllSelected,
  onToggleSelectAll,
  selectedIds,
  onToggleSelect,
  isTxReadOnly,
  canUpload,
  onDelete
}) => (
  <Table>
    <thead>
      <tr>
        <Th className="w-12 text-center">
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              ref={selectAllCheckboxRef}
              checked={isAllSelected}
              onChange={onToggleSelectAll}
              className="w-4 h-4 rounded-sm border-control accent-brand cursor-pointer"
              title={isAllSelected ? 'Deselect all visible records' : 'Select all visible records'}
            />
          </div>
        </Th>
        <Th>Material doc</Th>
        <Th>Posting date</Th>
        <Th className="text-center">Movement type</Th>
        <Th>Classification</Th>
        <Th>Part number</Th>
        <Th>Material description</Th>
        <Th numeric>Quantity</Th>
        <Th className="text-center">UOM</Th>
        <Th>SLOC</Th>
        <Th>Partner / line / vendor</Th>
        <Th numeric>Actions</Th>
      </tr>
    </thead>
    <tbody>
      {filteredList.length === 0 ? (
        <TableEmpty colSpan={12}>
          <EmptyState
            title="No SAP MB51 material documents found"
            body={searchTerm ? 'Try adjusting your search criteria.' : 'Upload an MB51 export file or add a material document to get started.'}
            action={
              searchTerm ? (
                <Button variant="secondary" size="sm" onClick={() => setSearchTerm('')}>
                  Clear search filter
                </Button>
              ) : undefined
            }
          />
        </TableEmpty>
      ) : (
        filteredList.map((tx) => {
          const isReadOnly = isTxReadOnly(tx);
          const isFG101 = tx.classification === 'FG_PRODUCTION_RECEIPT';
          const isRM101 = tx.classification === 'RMPM_RECEIPT';
          const isDisp601 = tx.classification === 'FG_DISPATCH';
          const isSelected = selectedIds.has(tx.id);

          return (
            <Tr
              key={tx.id}
              className={
                isReadOnly
                  ? 'bg-sunken/40 text-ink-muted'
                  : isSelected
                  ? 'bg-brand-tint'
                  : undefined
              }
            >
              <Td className="w-12 text-center">
                <div className="flex items-center justify-center">
                  {isReadOnly ? (
                    <div title={`Read-only: Posting date (${tx.postingDate}) is before MB52 baseline.`}>
                      <Lock className="w-3.5 h-3.5 text-ink-muted" />
                    </div>
                  ) : (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(tx.id)}
                      className="w-4 h-4 rounded-sm border-control accent-brand cursor-pointer"
                      aria-label={`Select ${tx.materialDocument}`}
                    />
                  )}
                </div>
              </Td>
              <Td>
                <span className="font-code text-xs font-medium px-1.5 py-0.5 rounded-sm bg-sunken border border-line text-ink">
                  {tx.materialDocument}
                </span>
              </Td>
              <Td className="text-xs tabular-nums text-ink-muted">{tx.postingDate}</Td>
              <Td className="text-center">
                <Badge tone={tx.movementType === '101' ? 'info' : 'neutral'} className="tabular-nums">
                  {tx.movementType}
                </Badge>
              </Td>
              <Td>
                {isFG101 && (
                  <Badge tone="info">
                    <Factory className="w-3 h-3" />
                    101 FG production
                  </Badge>
                )}
                {isRM101 && (
                  <Badge tone="ok">
                    <ArrowDownLeft className="w-3 h-3" />
                    101 RM/PM inward
                  </Badge>
                )}
                {isDisp601 && (
                  <Badge tone="neutral">
                    <Truck className="w-3 h-3" />
                    601 FG dispatch
                  </Badge>
                )}
                {!isFG101 && !isRM101 && !isDisp601 && (
                  <span className="text-xs text-ink-muted font-medium">Other</span>
                )}
              </Td>
              <Td className="font-code font-medium text-ink text-xs">{tx.partNumber}</Td>
              <Td className="text-ink font-medium text-xs">{tx.materialDescription}</Td>
              <Td numeric className="font-semibold text-ink">{tx.quantity.toLocaleString()}</Td>
              <Td className="text-center text-xs text-ink-muted">{tx.uom}</Td>
              <Td className="text-xs text-ink-muted">{tx.storageLocation}</Td>
              <Td className="text-xs text-ink-muted">{tx.vendorOrCustomer || '-'}</Td>
              <Td numeric>
                {!canUpload ? (
                  <span className="text-xs text-ink-muted">Read-only</span>
                ) : isReadOnly ? (
                  <Badge tone="neutral" title={`Read-only: Posting date (${tx.postingDate}) is before MB52 baseline.`}>
                    <Lock className="w-3 h-3" />
                    Locked
                  </Badge>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={() => onDelete(tx.id)}
                    className="text-danger-ink hover:bg-danger-tint"
                    title="Delete transaction"
                    aria-label={`Delete transaction ${tx.materialDocument}`}
                  />
                )}
              </Td>
            </Tr>
          );
        })
      )}
    </tbody>
  </Table>
);
