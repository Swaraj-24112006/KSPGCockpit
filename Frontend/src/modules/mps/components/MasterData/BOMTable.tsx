import React from 'react';
import { ChevronLeft, ChevronRight, Edit2, Trash2 } from 'lucide-react';
import { BOMItem } from '../../types';
import { BOMLineDTO } from '../../services/bomService';
import { Badge, Button, EmptyState, Spinner, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';

interface BOMTableProps {
  loading: boolean;
  apiData: BOMLineDTO[];
  displayData: BOMItem[];
  canManage: boolean;
  saving: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onEdit: (dto: BOMLineDTO) => void;
  onDelete: (id: number) => void;
}

export const BOMTable: React.FC<BOMTableProps> = ({
  loading,
  apiData,
  displayData,
  canManage,
  saving,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onEdit,
  onDelete
}) => (
  <div className="space-y-3">
    {loading && apiData.length === 0 ? (
      <div className="rounded-lg border border-line bg-surface py-12 text-center text-ink-muted">
        <Spinner size="lg" className="mx-auto mb-3 text-brand" />
        <p className="text-sm font-medium">Loading BOM data from server...</p>
      </div>
    ) : (
      <Table>
        <thead>
          <tr>
            <Th>Finished good (FG)</Th>
            <Th>Component code</Th>
            <Th>Component description</Th>
            <Th className="text-center">Category</Th>
            <Th numeric>Usage / FG</Th>
            <Th className="text-center">UOM</Th>
            <Th numeric>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {displayData.length === 0 ? (
            <TableEmpty colSpan={7}>
              <EmptyState
                title="No BOM records found"
                body="No BOM records match your search or category filter."
              />
            </TableEmpty>
          ) : (
            displayData.map((bom) => (
              <Tr key={bom.id}>
                <Td>
                  <div className="font-medium text-ink">
                    <span className="font-code text-xs font-semibold text-brand-ink bg-brand-tint px-1.5 py-0.5 rounded-sm">
                      {bom.fgCode}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">{bom.fgDescription}</div>
                </Td>
                <Td>
                  <span className="font-code font-medium text-ink">{bom.componentCode}</span>
                </Td>
                <Td className="text-ink font-medium">{bom.componentDescription}</Td>
                <Td className="text-center">
                  <Badge tone={bom.category === 'PM' ? 'info' : 'neutral'}>
                    {bom.category || 'RM'}
                  </Badge>
                </Td>
                <Td numeric className="font-semibold text-ink">
                  {bom.qty}
                </Td>
                <Td className="text-center text-xs text-ink-muted">{bom.uom}</Td>
                <Td numeric>
                  <div className="inline-flex items-center justify-end gap-1">
                    {!canManage ? (
                      <span className="text-xs text-ink-muted">Read-only</span>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Edit2}
                          onClick={() => {
                            const dto = apiData.find((d) => String(d.id) === bom.id);
                            if (dto) onEdit(dto);
                          }}
                          title="Edit BOM item"
                          aria-label={`Edit BOM item ${bom.componentCode}`}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          disabled={saving}
                          onClick={() => onDelete(Number(bom.id))}
                          className="text-danger-ink hover:bg-danger-tint"
                          title="Delete BOM item"
                          aria-label={`Delete BOM item ${bom.componentCode}`}
                        />
                      </>
                    )}
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    )}

    {totalPages > 1 && (
      <div className="flex items-center justify-between px-4 py-2.5 border border-line rounded-lg bg-surface text-sm">
        <span className="text-ink-muted">
          Page <span className="font-semibold text-ink tabular-nums">{currentPage}</span> of{' '}
          <span className="tabular-nums">{totalPages}</span> ({totalCount} total)
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={ChevronLeft}
            onClick={() => onFetchPage(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onFetchPage(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    )}
  </div>
);
