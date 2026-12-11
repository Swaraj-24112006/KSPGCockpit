import React, { useState } from 'react';
import { StandardWorksheetRow } from '../../types';
import { SAMPLE_STANDARD_WORKSHEET } from './components/tree/standardWorksheetData';
import { Badge, Banner, Button, Card, EmptyState, Input, Select, Table, Td, Th, Tr } from '../../ui';
import { cx } from '../../lib/cx';
import {
  Table as TableIcon,
  Plus,
  Trash2,
  Zap,
  FileSpreadsheet,
  Flame
} from 'lucide-react';

export { SAMPLE_STANDARD_WORKSHEET };

interface StandardWorksheetEditorProps {
  worksheet: StandardWorksheetRow[];
  onChange: (rows: StandardWorksheetRow[]) => void;
  onAutoGenerateTree?: (rows: StandardWorksheetRow[]) => void;
  isEditable?: boolean;
  compact?: boolean;
  onSyncRealtimeChange?: (enabled: boolean) => void;
  realtimeSync?: boolean;
}

export const StandardWorksheetEditor: React.FC<StandardWorksheetEditorProps> = ({
  worksheet = [],
  onChange,
  onAutoGenerateTree,
  isEditable = true,
  realtimeSync = true
}) => {
  const [successMessage, setSuccessMessage] = useState<string>('');

  const handleAddRow = () => {
    if (!isEditable) return;
    const nextIdx = worksheet.length + 1;
    const newRow: StandardWorksheetRow = {
      id: `sw-${Date.now()}-${nextIdx}`,
      stepNo: `OP ${nextIdx * 10}`,
      operationName: `Operation / Element ${nextIdx}`,
      category: nextIdx === 1 ? 'measurement' : nextIdx === 2 ? 'assembly' : 'component',
      standardSpec: '',
      bobObserved: '',
      wowObserved: '',
      status: 'pending',
      notes: ''
    };
    const updated = [...worksheet, newRow];
    onChange(updated);
    if (realtimeSync && onAutoGenerateTree) {
      onAutoGenerateTree(updated);
    }
  };

  const handleUpdateRow = (index: number, updates: Partial<StandardWorksheetRow>) => {
    if (!isEditable) return;
    const updated = worksheet.map((row, i) => i === index ? { ...row, ...updates } : row);
    onChange(updated);
    if (realtimeSync && onAutoGenerateTree) {
      onAutoGenerateTree(updated);
    }
  };

  const handleRemoveRow = (index: number) => {
    if (!isEditable) return;
    const updated = worksheet.filter((_, i) => i !== index);
    onChange(updated);
    if (realtimeSync && onAutoGenerateTree) {
      onAutoGenerateTree(updated);
    }
  };

  const handleLoadSample = () => {
    if (!isEditable) return;
    onChange(SAMPLE_STANDARD_WORKSHEET);
    if (onAutoGenerateTree) {
      onAutoGenerateTree(SAMPLE_STANDARD_WORKSHEET);
    }
    setSuccessMessage('Sample standard worksheet loaded and elimination tree generated.');
    setTimeout(() => setSuccessMessage(''), 3500);
  };

  const handleClearWorksheet = () => {
    if (!isEditable) return;
    onChange([]);
    if (onAutoGenerateTree) {
      onAutoGenerateTree([]);
    }
    setSuccessMessage('Standard worksheet cleared.');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleTriggerAutoGenerate = () => {
    if (onAutoGenerateTree) {
      onAutoGenerateTree(worksheet);
      setSuccessMessage('Elimination tree generated from worksheet rows.');
      setTimeout(() => setSuccessMessage(''), 3500);
    }
  };

  const eliminatedCount = worksheet.filter(r => r.status === 'eliminated').length;
  const targetCount = worksheet.filter(r => r.status === 'target').length;
  const pendingCount = worksheet.filter(r => r.status === 'pending' || r.status === 'suspect').length;

  return (
    <div className="space-y-4 select-none text-ink" id="standard-worksheet-container">
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
            <TableIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="info">Standard worksheet</Badge>
              <span className="text-xs text-ink-muted">
                Process parameters &amp; verification matrix
              </span>
            </div>
            <h3 className="text-base font-semibold text-ink mt-0.5">
              Standard work elements &amp; elimination inputs
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium bg-sunken px-3 py-1.5 rounded-md border border-line">
            <span className="text-ok-ink">{eliminatedCount} eliminated</span>
            <span className="text-line">|</span>
            <span className="text-danger-ink">{targetCount} Red X</span>
            <span className="text-line">|</span>
            <span className="text-warn-ink">{pendingCount} pending</span>
          </div>

          {isEditable && (
            <>
              <Button size="sm" variant="primary" icon={Plus} onClick={handleAddRow}>
                Add element row
              </Button>
              <Button size="sm" variant="secondary" icon={Zap} onClick={handleTriggerAutoGenerate}>
                Generate tree
              </Button>
              <Button size="sm" variant="secondary" icon={FileSpreadsheet} onClick={handleLoadSample}>
                Load sample
              </Button>
              {worksheet.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  aria-label="Clear worksheet"
                  onClick={handleClearWorksheet}
                />
              )}
            </>
          )}
        </div>
      </Card>

      {successMessage && (
        <Banner tone="ok">{successMessage}</Banner>
      )}

      <Table>
        <thead>
          <tr>
            <Th className="text-center w-16">Op #</Th>
            <Th className="w-52">Work element / parameter</Th>
            <Th className="w-36">Category</Th>
            <Th className="w-48">Standard spec / tolerance</Th>
            <Th className="w-44 text-ok-ink">BOB observed (good)</Th>
            <Th className="w-44 text-danger-ink">WOW observed (bad)</Th>
            <Th className="text-center w-36">Verification status</Th>
            <Th>Findings / elimination rationale</Th>
            {isEditable && <Th className="text-center w-12">Act</Th>}
          </tr>
        </thead>
        <tbody>
          {worksheet.length === 0 ? (
            <tr>
              <td colSpan={isEditable ? 9 : 8} className="p-4">
                <EmptyState
                  title="Standard worksheet is blank"
                  body='Add rows to log process parameters and observations, or click "Load sample" to test with fuel pump data.'
                  action={
                    isEditable ? (
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="primary" icon={Plus} onClick={handleAddRow}>
                          Add first element
                        </Button>
                        <Button size="sm" variant="secondary" icon={FileSpreadsheet} onClick={handleLoadSample}>
                          Load sample
                        </Button>
                      </div>
                    ) : undefined
                  }
                />
              </td>
            </tr>
          ) : (
            worksheet.map((row, idx) => (
              <Tr
                key={row.id || idx}
                status={row.status === 'target' ? 'danger' : row.status === 'eliminated' ? 'ok' : undefined}
              >
                <Td className="text-center font-code font-semibold text-ink">
                  {isEditable ? (
                    <Input
                      type="text"
                      value={row.stepNo}
                      onChange={(e) => handleUpdateRow(idx, { stepNo: e.target.value })}
                      placeholder="OP 10"
                      className="text-center font-code"
                    />
                  ) : (
                    row.stepNo
                  )}
                </Td>

                <Td>
                  {isEditable ? (
                    <Input
                      type="text"
                      value={row.operationName}
                      onChange={(e) => handleUpdateRow(idx, { operationName: e.target.value })}
                      placeholder="Element / parameter..."
                    />
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {row.status === 'target' && <Flame className="w-3.5 h-3.5 text-danger shrink-0" />}
                      <span className="font-semibold text-ink">{row.operationName}</span>
                    </div>
                  )}
                </Td>

                <Td>
                  {isEditable ? (
                    <Select
                      value={row.category}
                      onChange={(e) => handleUpdateRow(idx, { category: e.target.value as any })}
                    >
                      <option value="measurement">Measurement (ΔM)</option>
                      <option value="assembly">Assembly process</option>
                      <option value="component">Child part</option>
                      <option value="parameter">Machine param</option>
                    </Select>
                  ) : (
                    <Badge tone="neutral">{row.category}</Badge>
                  )}
                </Td>

                <Td>
                  {isEditable ? (
                    <Input
                      type="text"
                      value={row.standardSpec}
                      onChange={(e) => handleUpdateRow(idx, { standardSpec: e.target.value })}
                      placeholder="e.g. 25 ± 2 Nm / spec"
                    />
                  ) : (
                    <span className="text-ink-muted">{row.standardSpec || '—'}</span>
                  )}
                </Td>

                <Td className="bg-ok-tint/20">
                  {isEditable ? (
                    <Input
                      type="text"
                      value={row.bobObserved}
                      onChange={(e) => handleUpdateRow(idx, { bobObserved: e.target.value })}
                      placeholder="e.g. 215 bar (Good)"
                    />
                  ) : (
                    <span className="text-ok-ink font-medium">{row.bobObserved || '—'}</span>
                  )}
                </Td>

                <Td className="bg-danger-tint/20">
                  {isEditable ? (
                    <Input
                      type="text"
                      value={row.wowObserved}
                      onChange={(e) => handleUpdateRow(idx, { wowObserved: e.target.value })}
                      placeholder="e.g. 142 bar (Bad)"
                    />
                  ) : (
                    <span className="text-danger-ink font-medium">{row.wowObserved || '—'}</span>
                  )}
                </Td>

                <Td className="text-center">
                  {isEditable ? (
                    <Select
                      value={row.status}
                      onChange={(e) => handleUpdateRow(idx, { status: e.target.value as any })}
                    >
                      <option value="eliminated">Eliminated (OK)</option>
                      <option value="target">Red X target</option>
                      <option value="suspect">Suspect</option>
                      <option value="pending">Pending</option>
                    </Select>
                  ) : (
                    <Badge
                      tone={
                        row.status === 'eliminated'
                          ? 'info'
                          : row.status === 'target'
                          ? 'danger'
                          : row.status === 'suspect'
                          ? 'warn'
                          : 'neutral'
                      }
                    >
                      {row.status === 'eliminated' ? 'Eliminated' :
                       row.status === 'target' ? 'Red X' :
                       row.status === 'suspect' ? 'Suspect' : 'Pending'}
                    </Badge>
                  )}
                </Td>

                <Td>
                  {isEditable ? (
                    <Input
                      type="text"
                      value={row.notes || ''}
                      onChange={(e) => handleUpdateRow(idx, { notes: e.target.value })}
                      placeholder="Evidence, notes, elimination rationale..."
                    />
                  ) : (
                    <span className="text-ink-muted text-xs">{row.notes || '—'}</span>
                  )}
                </Td>

                {isEditable && (
                  <Td className="text-center">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={Trash2}
                      aria-label="Delete row"
                      onClick={() => handleRemoveRow(idx)}
                    />
                  </Td>
                )}
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
};
