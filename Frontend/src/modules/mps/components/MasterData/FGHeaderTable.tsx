import React from 'react';
import { ChevronLeft, ChevronRight, Edit2, Trash2 } from 'lucide-react';
import { FGHeaderDTO } from '../../services/fgHeaderService';
import { Badge, Button, EmptyState, Spinner, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';

interface FGHeaderTableProps {
  data: FGHeaderDTO[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onEdit: (item: FGHeaderDTO) => void;
  onDelete: (item: FGHeaderDTO) => void;
}

export const FGHeaderTable: React.FC<FGHeaderTableProps> = ({
  data,
  loading,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onEdit,
  onDelete
}) => (
  <div className="space-y-3">
    <Table>
      <thead>
        <tr>
          <Th>FG code</Th>
          <Th>Description</Th>
          <Th className="text-center">Active BOM version</Th>
          <Th className="text-center">Status</Th>
          <Th numeric>Actions</Th>
        </tr>
      </thead>
      <tbody>
        {loading && data.length === 0 ? (
          <TableEmpty colSpan={5}>
            <div className="py-6 text-ink-muted">
              <Spinner size="lg" className="mx-auto mb-2 text-brand" />
              <div className="text-sm">Loading Finished Goods headers...</div>
            </div>
          </TableEmpty>
        ) : data.length === 0 ? (
          <TableEmpty colSpan={5}>
            <EmptyState
              title="No finished goods found"
              body="No Finished Goods headers match your filter criteria."
            />
          </TableEmpty>
        ) : (
          data.map((item) => (
            <Tr
              key={item.fg_code}
              status={!item.is_active ? 'warn' : undefined}
              className={!item.is_active ? 'opacity-70' : undefined}
            >
              <Td>
                <span className="font-code font-semibold text-brand-ink">{item.fg_code}</span>
              </Td>
              <Td className="font-medium text-ink max-w-md truncate">
                {item.fg_description}
              </Td>
              <Td className="text-center">
                <Badge tone="info" className="font-code">
                  {item.active_bom_version}
                </Badge>
              </Td>
              <Td className="text-center">
                <Badge tone={item.is_active ? 'ok' : 'danger'}>
                  {item.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </Td>
              <Td numeric>
                <div className="inline-flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Edit2}
                    onClick={() => onEdit(item)}
                    title="Edit Finished Good"
                    aria-label={`Edit ${item.fg_code}`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={() => onDelete(item)}
                    className="text-danger-ink hover:bg-danger-tint"
                    title="Delete Finished Good"
                    aria-label={`Delete ${item.fg_code}`}
                  />
                </div>
              </Td>
            </Tr>
          ))
        )}
      </tbody>
    </Table>

    {totalPages > 1 && (
      <div className="flex items-center justify-between px-4 py-2.5 border border-line rounded-lg bg-surface text-sm text-ink-muted">
        <div>
          Page <strong className="text-ink tabular-nums">{currentPage}</strong> of{' '}
          <strong className="text-ink tabular-nums">{totalPages}</strong> ({totalCount} total)
        </div>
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
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    )}
  </div>
);
