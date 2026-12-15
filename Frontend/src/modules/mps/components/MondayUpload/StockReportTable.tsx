import React from 'react';
import { AlertTriangle, CheckCircle2, Edit2, Lock, Trash2 } from 'lucide-react';
import { Badge, Button, EmptyState, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { StockReportItem } from '../../types';

interface StockReportTableProps {
  filteredStocks: StockReportItem[];
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  selectAllCheckboxRef: React.RefObject<HTMLInputElement | null>;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  isItemReadOnly: (item: StockReportItem) => boolean;
  openingStockDate: string;
  canUpload: boolean;
  onEdit: (item: StockReportItem) => void;
  onDelete: (id: string) => void;
}

export const StockReportTable: React.FC<StockReportTableProps> = ({
  filteredStocks,
  searchTerm,
  setSearchTerm,
  selectAllCheckboxRef,
  isAllSelected,
  onToggleSelectAll,
  selectedIds,
  onToggleSelect,
  isItemReadOnly,
  openingStockDate,
  canUpload,
  onEdit,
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
        <Th>Part number</Th>
        <Th>Material description</Th>
        <Th className="text-center">Type</Th>
        <Th numeric>Unrestricted stock</Th>
        <Th numeric>In quality</Th>
        <Th numeric>Safety stock</Th>
        <Th className="text-center">UOM</Th>
        <Th>Storage location</Th>
        <Th className="text-center">Opening date</Th>
        <Th className="text-center">Stock health</Th>
        <Th numeric>Actions</Th>
      </tr>
    </thead>
    <tbody>
      {filteredStocks.length === 0 ? (
        <TableEmpty colSpan={12}>
          <EmptyState
            title="No stock records found"
            body={searchTerm ? 'Try adjusting your search criteria.' : 'Upload an MB52 stock report or add a record to get started.'}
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
        filteredStocks.map((stock) => {
          const isReadOnly = isItemReadOnly(stock);
          const isLow = !isReadOnly && stock.unrestrictedStock < stock.safetyStock;
          const isSelected = selectedIds.has(stock.id);

          return (
            <Tr
              key={stock.id}
              status={isLow ? 'warn' : undefined}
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
                    <div title="Read-only: Historical data before MB52 upload baseline is locked">
                      <Lock className="w-3.5 h-3.5 text-ink-muted" />
                    </div>
                  ) : (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(stock.id)}
                      className="w-4 h-4 rounded-sm border-control accent-brand cursor-pointer"
                      aria-label={`Select ${stock.partNumber}`}
                    />
                  )}
                </div>
              </Td>
              <Td className="text-xs">
                <span
                  className={`font-code px-1.5 py-0.5 rounded-sm border font-semibold ${
                    isReadOnly
                      ? 'bg-sunken text-ink-muted border-line'
                      : stock.materialType === 'FG'
                      ? 'bg-brand-tint text-brand-ink border-line'
                      : 'bg-surface text-ink border-line'
                  }`}
                >
                  {stock.partNumber}
                </span>
              </Td>
              <Td className={`font-medium text-xs ${isReadOnly ? 'text-ink-muted' : 'text-ink'}`}>
                {stock.materialDescription}
                {stock.isPreviousUpload && (
                  <span className="ml-2 text-xs text-ink-muted font-normal">(Zeroed previous upload)</span>
                )}
              </Td>
              <Td className="text-center">
                <Badge tone={isReadOnly ? 'neutral' : stock.materialType === 'FG' ? 'info' : 'neutral'}>
                  {stock.materialType}
                </Badge>
              </Td>
              <Td numeric className={`font-semibold ${isReadOnly ? 'text-ink-muted' : 'text-ink'}`}>
                {stock.unrestrictedStock.toLocaleString()}
              </Td>
              <Td numeric className="text-ink-muted text-xs">
                {stock.inQualityInsp.toLocaleString()}
              </Td>
              <Td numeric className="text-ink-muted text-xs">
                {stock.safetyStock.toLocaleString()}
              </Td>
              <Td className="text-center text-xs text-ink-muted">{stock.uom}</Td>
              <Td className="text-xs text-ink-muted">{stock.storageLocation}</Td>
              <Td className="text-center tabular-nums text-xs text-ink-muted">
                {stock.stockDate || stock.lastUpdated?.slice(0, 10) || openingStockDate}
              </Td>
              <Td className="text-center">
                {isReadOnly ? (
                  <Badge tone="neutral">
                    <Lock className="w-3 h-3" />
                    {stock.isPreviousUpload ? 'Zeroed past' : 'Read-only'}
                  </Badge>
                ) : isLow ? (
                  <Badge tone="warn">
                    <AlertTriangle className="w-3 h-3" />
                    Low stock
                  </Badge>
                ) : (
                  <Badge tone="ok">
                    <CheckCircle2 className="w-3 h-3" />
                    Active baseline
                  </Badge>
                )}
              </Td>
              <Td numeric>
                <div className="inline-flex items-center justify-end gap-1">
                  {!canUpload ? (
                    <span className="text-xs text-ink-muted">Read-only</span>
                  ) : isReadOnly ? (
                    <Badge
                      tone="neutral"
                      title={`Read-only: Upload date (${stock.stockDate || openingStockDate}) is prior to active baseline.`}
                    >
                      <Lock className="w-3 h-3" />
                      Locked
                    </Badge>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Edit2}
                        onClick={() => onEdit(stock)}
                        title="Edit stock"
                        aria-label={`Edit ${stock.partNumber}`}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Trash2}
                        onClick={() => onDelete(stock.id)}
                        className="text-danger-ink hover:bg-danger-tint"
                        title="Delete"
                        aria-label={`Delete ${stock.partNumber}`}
                      />
                    </>
                  )}
                </div>
              </Td>
            </Tr>
          );
        })
      )}
    </tbody>
  </Table>
);
