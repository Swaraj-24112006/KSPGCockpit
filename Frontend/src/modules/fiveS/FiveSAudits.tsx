import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { FiveSAudit } from '../../types';
import {
  Badge, Button, Card, Dialog, EmptyState, Field, Input, PageHeader, Select, Stat,
  Table, TableEmpty, Td, Textarea, Th, Tr, type BadgeTone,
} from '../../ui';

interface FiveSAuditsProps {
  audits: FiveSAudit[];
  onAddAudit: (data: Partial<FiveSAudit>) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
}

const AREAS = [
  'Assembly Line A (Pune)',
  'Welding Shop - Chennai',
  'Hosur Machine Shop',
  'Pune Heat Treat Room',
];

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  Excellent: { label: 'Excellent', tone: 'ok' },
  Good: { label: 'Good', tone: 'neutral' },
  'Needs Improvement': { label: 'Needs improvement', tone: 'warn' },
};

const STANDARD = [
  { name: '1. Sort (Seiri)', text: 'Eliminate all unneeded items from the workstation. Keep only what is critical for production.' },
  { name: '2. Set in order (Seiton)', text: 'A place for everything and everything in its place. Use shadow boards and floor marking tags.' },
  { name: '3. Shine (Seiso)', text: 'Clean the work area daily. Prevent oil leaks and dust accumulation on machines.' },
  { name: '4. Standardize (Seiketsu)', text: 'Create visual SOPs, checklists, and color codes to maintain high standards consistently.' },
  { name: '5. Sustain (Shitsuke)', text: 'Make 5S a habit. Conduct regular plant-wide audit loops and recognize winning teams.' },
];

export default function FiveSAudits({
  audits,
  onAddAudit,
  initialAction,
  onClearInitialAction
}: FiveSAuditsProps) {
  const [showLogModal, setShowLogModal] = useState(false);

  useEffect(() => {
    if (initialAction === 'log-audit') {
      setShowLogModal(true);
      if (onClearInitialAction) onClearInitialAction();
    }
  }, [initialAction]);

  // Form State
  const [area, setArea] = useState('Assembly Line A (Pune)');
  const [auditor, setAuditor] = useState('Amit Mehta (Kaizen Lead)');
  const [sort, setSort] = useState(4);
  const [setInOrder, setSetInOrder] = useState(4);
  const [shine, setShine] = useState(4);
  const [standardize, setStandardize] = useState(4);
  const [sustain, setSustain] = useState(4);
  const [remarks, setRemarks] = useState('');

  const scoreRows = [
    { label: '1. Sort (Seiri)', value: sort, set: setSort },
    { label: '2. Set in order (Seiton)', value: setInOrder, set: setSetInOrder },
    { label: '3. Shine (Seiso)', value: shine, set: setShine },
    { label: '4. Standardize (Seiketsu)', value: standardize, set: setStandardize },
    { label: '5. Sustain (Shitsuke)', value: sustain, set: setSustain },
  ];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onAddAudit({
      area,
      auditor,
      sortScore: sort,
      setInOrderScore: setInOrder,
      shineScore: shine,
      standardizeScore: standardize,
      sustainScore: sustain,
      remarks,
      auditDate: new Date().toISOString().split('T')[0]
    });
    setShowLogModal(false);
    setRemarks('');
    alert('5S audit recorded');
  };

  const closeDialog = () => setShowLogModal(false);
  const openDialog = () => setShowLogModal(true);

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6" id="fives-module">
      <PageHeader
        title="5S workplace audits"
        actions={
          <Button variant="primary" icon={Plus} onClick={openDialog}>
            Record 5S audit
          </Button>
        }
      />

      <Table>
        <thead>
          <tr>
            <Th>Area</Th>
            <Th>Date</Th>
            <Th>Auditor</Th>
            <Th numeric>Sort</Th>
            <Th numeric>Set in order</Th>
            <Th numeric>Shine</Th>
            <Th numeric>Standardize</Th>
            <Th numeric>Sustain</Th>
            <Th numeric>Score</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {audits.length === 0 ? (
            <TableEmpty colSpan={10}>
              <EmptyState
                title="No 5S audits recorded yet"
                body="Record the first audit for this plant to start tracking scores."
                action={<Button icon={Plus} onClick={openDialog}>Record 5S audit</Button>}
              />
            </TableEmpty>
          ) : (
            audits.map((a) => {
              const status = STATUS[a.status] ?? { label: a.status, tone: 'neutral' as BadgeTone };
              return (
                <Tr key={a.id} status={status.tone === 'warn' ? 'warn' : undefined}>
                  <Td className="min-w-56">
                    <div className="font-medium">{a.area}</div>
                    {a.remarks && <p className="text-xs text-ink-muted mt-0.5 max-w-prose">{a.remarks}</p>}
                  </Td>
                  <Td className="whitespace-nowrap">{a.auditDate}</Td>
                  <Td>{a.auditor}</Td>
                  <Td numeric>{a.sortScore}/5</Td>
                  <Td numeric>{a.setInOrderScore}/5</Td>
                  <Td numeric>{a.shineScore}/5</Td>
                  <Td numeric>{a.standardizeScore}/5</Td>
                  <Td numeric>{a.sustainScore}/5</Td>
                  <Td numeric className="font-medium">{a.totalScore}%</Td>
                  <Td className="whitespace-nowrap"><Badge tone={status.tone} dot>{status.label}</Badge></Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </Table>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_14rem] items-start">
        <Card>
          <h2 className="text-base font-semibold text-ink">5S methodology</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STANDARD.map((s) => (
              <div key={s.name}>
                <dt className="text-sm font-semibold text-ink">{s.name}</dt>
                <dd className="text-sm text-ink-muted mt-1">{s.text}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Stat label="Target score" value="85%+" hint="Rated Excellent" />
      </div>

      <Dialog
        open={showLogModal}
        onClose={closeDialog}
        title="Record 5S audit"
        footer={
          <>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button type="submit" form="fives-audit-form" variant="primary">Record audit</Button>
          </>
        }
      >
        <form id="fives-audit-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="Audit area">
            <Select value={area} onChange={(e) => setArea(e.target.value)}>
              {AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </Field>

          <fieldset className="space-y-1">
            <legend className="text-sm font-medium text-ink mb-1">Scores, 1 to 5</legend>
            {scoreRows.map((r) => (
              <label key={r.label} className="flex items-center gap-3 text-sm text-ink min-h-[var(--control-h)]">
                <span className="flex-1">{r.label}</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={r.value}
                  onChange={(e) => r.set(Number(e.target.value))}
                  className="w-40 accent-brand"
                />
                <span className="w-10 text-right tabular-nums">{r.value}/5</span>
              </label>
            ))}
          </fieldset>

          <Field label="Auditor name">
            <Input type="text" value={auditor} onChange={(e) => setAuditor(e.target.value)} />
          </Field>

          <Field label="Remarks and observations" hint="Note best practices to share and any actions needed.">
            <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
          </Field>
        </form>
      </Dialog>
    </div>
  );
}
