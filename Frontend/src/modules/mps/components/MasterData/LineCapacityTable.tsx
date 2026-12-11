import React from 'react';
import { Check, ChevronLeft, ChevronRight, Edit2, Trash2, X } from 'lucide-react';
import { Badge, Button, EmptyState, Input, Spinner, Table, TableEmpty, Td, Th, Tr } from '../../../../ui';
import { LineCapacityMasterDTO } from '../../services/lineCapacityService';

interface LineCapacityTableProps {
  apiData: LineCapacityMasterDTO[];
  loading: boolean;
  saving: boolean;
  canManage: boolean;
  inlineEditFg: string | null;
  inlineOutput: string;
  setInlineOutput: (val: string) => void;
  inlineEfficiency: string;
  setInlineEfficiency: (val: string) => void;
  defaultEffPctInput: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onFetchPage: (page: number) => void;
  onStartEdit: (row: LineCapacityMasterDTO) => void;
  onCancelEdit: () => void;
  onSaveEdit: (fgCode: string) => void;
  onDelete: (row: LineCapacityMasterDTO) => void;
}

export const LineCapacityTable: React.FC<LineCapacityTableProps> = ({
  apiData,
  loading,
  saving,
  canManage,
  inlineEditFg,
  inlineOutput,
  setInlineOutput,
  inlineEfficiency,
  setInlineEfficiency,
  defaultEffPctInput,
  currentPage,
  totalPages,
  totalCount,
  onFetchPage,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete
}) => (
  <div className="space-y-3">
    <Table>
      <thead>
        <tr>
          <Th>Line</Th>
          <Th>Mini factory</Th>
          <Th>FG code (part no.)</Th>
          <Th>Description</Th>
          <Th numeric>Output / hr</Th>
          <Th numeric>Line efficiency %</Th>
          <Th numeric>Effective output / hr</Th>
          <Th numeric>Actions</Th>
        </tr>
      </thead>
      <tbody>
        {loading && apiData.length === 0 ? (
          <TableEmpty colSpan={8}>
            <div className="py-6 text-ink-muted">
              <Spinner size="lg" className="text-brand mx-auto mb-2" />
              <span>Loading line capacity records...</span>
            </div>
          </TableEmpty>
        ) : apiData.length === 0 ? (
          <TableEmpty colSpan={8}>
            <EmptyState
              title="No line capacity records found"
              body="Download the CSV template, upload capacities, or add an FG rate manually."
            />
          </TableEmpty>
        ) : (
          apiData.map((row) => {
            const isEditing = inlineEditFg === row.fg_code;
            const isDefaultEff = row.efficiency === null || row.efficiency === undefined;
            return (
              <Tr key={row.id}>
                <Td>
                  <Badge tone="neutral">{row.line || 'Unassigned'}</Badge>
                </Td>
                <Td className="text-xs text-ink-muted">
                  {row.mini_factory || '—'}
                </Td>
                <Td>
                  <span className="font-code font-semibold text-ink">{row.fg_code}</span>
                </Td>
                <Td className="text-ink">{row.fg_description}</Td>
                <Td numeric>
                  {isEditing ? (
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={inlineOutput}
                      onChange={(e) => setInlineOutput(e.target.value)}
                      className="w-24 text-right text-xs tabular-nums ml-auto"
                    />
                  ) : (
                    <span className="font-semibold text-ink">
                      {Number(row.max_output_per_hr).toLocaleString()}
                    </span>
                  )}
                </Td>
                <Td numeric>
                  {isEditing ? (
                    <Input
                      type="number"
                      step="0.5"
                      min="1"
                      max="100"
                      placeholder={`Default (${defaultEffPctInput}%)`}
                      value={inlineEfficiency}
                      onChange={(e) => setInlineEfficiency(e.target.value)}
                      className="w-28 text-right text-xs tabular-nums ml-auto"
                    />
                  ) : isDefaultEff ? (
                    <Badge tone="neutral">Default ({row.effective_efficiency}%)</Badge>
                  ) : (
                    <Badge tone="ok">{row.efficiency}%</Badge>
                  )}
                </Td>
                <Td numeric className="font-semibold text-ok-ink">
                  {Number(row.effective_output_per_hr).toLocaleString()}
                </Td>
                <Td numeric>
                  {canManage ? (
                    isEditing ? (
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Check}
                          disabled={saving}
                          onClick={() => onSaveEdit(row.fg_code)}
                          className="text-ok-ink hover:bg-ok-tint"
                          title="Save"
                          aria-label="Save rate"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={X}
                          disabled={saving}
                          onClick={onCancelEdit}
                          title="Cancel"
                          aria-label="Cancel edit"
                        />
                      </div>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Edit2}
                          onClick={() => onStartEdit(row)}
                          title="Inline edit rate and efficiency"
                          aria-label={`Edit ${row.fg_code}`}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Trash2}
                          onClick={() => onDelete(row)}
                          className="text-danger-ink hover:bg-danger-tint"
                          title="Delete rate"
                          aria-label={`Delete ${row.fg_code}`}
                        />
                      </div>
                    )
                  ) : (
                    <span className="text-xs text-ink-muted">Read-only</span>
                  )}
                </Td>
              </Tr>
            );
          })
        )}
      </tbody>
    </Table>

    {totalPages > 1 && (
      <div className="flex items-center justify-between px-4 py-2.5 border border-line rounded-lg bg-surface text-xs text-ink-muted">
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
            Prev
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
