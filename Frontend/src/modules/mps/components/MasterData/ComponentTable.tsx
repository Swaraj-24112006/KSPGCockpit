import React from 'react';
import { ChevronLeft, ChevronRight, Edit2, Share2, Trash2 } from 'lucide-react';
import { ComponentDTO } from '../../services/componentService';
import { Badge, Button, EmptyState, Spinner, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';

interface ComponentTableProps {
  data: ComponentDTO[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onEdit: (item: ComponentDTO) => void;
  onDelete: (item: ComponentDTO) => void;
}

export const ComponentTable: React.FC<ComponentTableProps> = ({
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
          <Th>Component code</Th>
          <Th>Description</Th>
          <Th className="text-center">Category</Th>
          <Th className="text-center">UOM</Th>
          <Th className="text-center">Common part</Th>
          <Th className="text-center">Status</Th>
          <Th numeric>Actions</Th>
        </tr>
      </thead>
      <tbody>
        {loading && data.length === 0 ? (
          <TableEmpty colSpan={7}>
            <div className="py-6 text-ink-muted">
              <Spinner size="lg" className="mx-auto mb-2 text-brand" />
              <div className="text-sm">Loading RM/PM components...</div>
            </div>
          </TableEmpty>
        ) : data.length === 0 ? (
          <TableEmpty colSpan={7}>
            <EmptyState
              title="No components found"
              body="No components match your filter criteria. Try clearing the search or category filters."
            />
          </TableEmpty>
        ) : (
          data.map((item) => (
            <Tr
              key={item.component_code}
              status={!item.is_active ? 'warn' : undefined}
              className={!item.is_active ? 'opacity-70' : undefined}
            >
              <Td>
                <span className="font-code font-semibold text-brand-ink">{item.component_code}</span>
              </Td>
              <Td className="font-medium text-ink max-w-md truncate">
                {item.component_description}
              </Td>
              <Td className="text-center">
                <Badge tone={item.category === 'PM' ? 'info' : 'neutral'}>{item.category}</Badge>
              </Td>
              <Td className="text-center text-xs text-ink-muted">{item.uom}</Td>
              <Td className="text-center">
                {item.is_common_part ? (
                  <Badge tone="info">
                    <Share2 className="w-3 h-3" />
                    Shared in {item.shared_in_fgs_count} FGs
                  </Badge>
                ) : (
                  <span className="text-xs text-ink-muted">Single FG</span>
                )}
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
                    title="Edit component"
                    aria-label={`Edit ${item.component_code}`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={() => onDelete(item)}
                    className="text-danger-ink hover:bg-danger-tint"
                    title="Delete component"
                    aria-label={`Delete ${item.component_code}`}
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
