import { useState } from 'react';
import { Download, Plus, Save, Trash2 } from 'lucide-react';
import {
  Badge, Banner, Button, Card, Checkbox, Dialog, EmptyState, Field, Input,
  PageHeader, Select, Skeleton, Spinner, Stat, Table, TableEmpty, Tabs, Td,
  Textarea, Th, ToastProvider, Tr, useToast,
} from './index';

type Density = '' | 'touch' | 'compact';

function KitchenBody() {
  const toast = useToast();
  const [density, setDensity] = useState<Density>('');
  const [tab, setTab] = useState('overview');
  const [dialogSize, setDialogSize] = useState<'sm' | 'md' | 'lg' | null>(null);
  const [checked, setChecked] = useState(true);
  const [code, setCode] = useState('KAIZEN-104');

  const densityAttr = density ? { 'data-density': density } : {};

  return (
    <div {...densityAttr} className="min-h-screen bg-canvas text-ink p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <PageHeader
          back={{ label: 'Back to Cockpit', href: '#' }}
          title="Cockpit UI primitives"
          description="Shared React 19 primitives using semantic tokens and responsive container densities."
          actions={
            <>
              {(['', 'touch', 'compact'] as Density[]).map((d) => (
                <Button
                  key={d || 'default'}
                  size="sm"
                  variant={density === d ? 'primary' : 'secondary'}
                  onClick={() => setDensity(d)}
                >
                  {d === '' ? 'Default density' : d === 'touch' ? 'Touch density' : 'Compact density'}
                </Button>
              ))}
              <Button variant="primary" icon={Save} onClick={() => toast('Saved changes', 'ok')}>
                Save changes
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat label="Open Kaizens" value={14} hint="Updated today" />
          <Stat label="Closed on time" value="92%" tone="ok" hint="Target 90%" />
          <Stat label="Due this week" value={5} tone="warn" hint="Action needed soon" />
          <Stat label="Overdue red flags" value={2} tone="danger" hint="Line stop priority" />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Banner tone="info" title="Shift handover">Review open items before 14:00.</Banner>
          <Banner tone="ok" title="Audit passed">Line 2 met 5S target score.</Banner>
          <Banner tone="warn" title="Inspection due" action={<Button size="sm">Open sheet</Button>}>Two stations need verification.</Banner>
          <Banner tone="danger" title="Containment overdue">Part 4401-B awaits QA sign-off.</Banner>
        </div>

        <Card>
          <h2 className="text-base font-semibold mb-3">Buttons and badges</h2>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <Button variant="primary" icon={Plus}>Raise red flag</Button>
            <Button variant="secondary" icon={Download}>Export to PDF</Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="danger" icon={Trash2}>Delete draft</Button>
            <Button variant="primary" loading>Saving</Button>
            <Button size="sm" variant="primary">Small primary</Button>
            <Button size="sm" variant="secondary">Small secondary</Button>
            <Button size="sm" variant="ghost">Small ghost</Button>
            <Button size="sm" variant="danger">Small danger</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Draft</Badge>
            <Badge tone="info" dot>In review</Badge>
            <Badge tone="ok" dot>Approved</Badge>
            <Badge tone="warn" dot>Due soon</Badge>
            <Badge tone="danger" dot>Overdue</Badge>
          </div>
        </Card>

        <div className="grid md:grid-cols-4 gap-4">
          <Card stripe="ok"><div className="text-sm font-semibold">Card stripe ok</div><p className="text-xs text-ink-muted mt-1">Andon stripe with 8px corners.</p></Card>
          <Card stripe="warn"><div className="text-sm font-semibold">Card stripe warn</div><p className="text-xs text-ink-muted mt-1">Attention needed soon.</p></Card>
          <Card stripe="danger"><div className="text-sm font-semibold">Card stripe danger</div><p className="text-xs text-ink-muted mt-1">Critical line stop issue.</p></Card>
          <Card stripe="brand" padding="none"><div className="p-4 text-sm font-semibold">Padding none + brand</div></Card>
        </div>

        <Card>
          <Tabs
            tabs={[
              { id: 'overview', label: 'Overview', count: 12 },
              { id: 'forms', label: 'Fields and feedback', count: 4 },
              { id: 'empty', label: 'Empty and loading' },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'overview' && (
            <div className="mt-4">
              <Table>
                <thead>
                  <tr>
                    <Th>Record ID</Th><Th>Station</Th><Th>Status</Th><Th numeric>Savings (INR)</Th>
                  </tr>
                </thead>
                <tbody>
                  <Tr status="ok"><Td className="font-code">KZ-2026-014</Td><Td>Vacuum Pump Line A</Td><Td><Badge tone="ok" dot>Closed</Badge></Td><Td numeric>1,50,000</Td></Tr>
                  <Tr status="warn"><Td className="font-code">RF-2026-009</Td><Td>Brazing Cell 02</Td><Td><Badge tone="warn" dot>Due soon</Badge></Td><Td numeric>42,500</Td></Tr>
                  <Tr status="danger"><Td className="font-code">RF-2026-011</Td><Td>Pneumatic Press 04</Td><Td><Badge tone="danger" dot>Overdue</Badge></Td><Td numeric>0</Td></Tr>
                </tbody>
              </Table>
            </div>
          )}
          {tab === 'forms' && (
            <div className="grid md:grid-cols-2 gap-4 mt-4">
              <Field label="Reference code" required hint="Use capital letters and numbers.">
                <Input value={code} onChange={(e) => setCode(e.target.value)} />
              </Field>
              <Field label="Target line" error="Select a production line before saving.">
                <Select defaultValue=""><option value="">Select line...</option><option value="L1">Assembly Line 1</option></Select>
              </Field>
              <Field label="Countermeasure notes">
                <Textarea placeholder="Describe the permanent corrective action" />
              </Field>
              <div className="flex flex-col justify-between gap-2">
                <Checkbox label="Include in monthly CFT review" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setDialogSize('sm')}>Open sm dialog</Button>
                  <Button size="sm" onClick={() => setDialogSize('md')}>Open md dialog</Button>
                  <Button size="sm" onClick={() => setDialogSize('lg')}>Open lg dialog</Button>
                  <Button size="sm" variant="primary" onClick={() => toast('Red flag raised', 'danger')}>Trigger toast</Button>
                </div>
              </div>
            </div>
          )}
          {tab === 'empty' && (
            <div className="space-y-4 mt-4">
              <Table>
                <thead><tr><Th>ID</Th><Th>Summary</Th><Th numeric>Hours</Th></tr></thead>
                <tbody><TableEmpty colSpan={3}><EmptyState title="No red flags this week" body="Raise one when you see a problem on the line." action={<Button variant="primary" size="sm">Raise red flag</Button>} /></TableEmpty></tbody>
              </Table>
              <div className="flex items-center gap-4">
                <Spinner size="sm" /><Spinner size="md" /><Spinner size="lg" />
                <Skeleton className="h-4 w-48" /><Skeleton className="h-8 w-28" />
              </div>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-base font-semibold mb-3">All three densities</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {([['Default (36px / 40px)', undefined], ['Touch (44px / 52px)', 'touch'], ['Compact (32px / 32px)', 'compact']] as const).map(([title, d]) => (
              <div key={title} {...(d ? { 'data-density': d } : {})} className="rounded-lg border border-line bg-canvas p-3 space-y-3">
                <div className="text-xs font-medium text-ink-muted">{title}</div>
                <Field label="Part number"><Input defaultValue="4401-B" /></Field>
                <div className="flex gap-2"><Button variant="primary">Save changes</Button><Button>Cancel</Button></div>
                <Table><tbody><Tr status="ok"><Td>Row height</Td><Td numeric>100</Td></Tr></tbody></Table>
              </div>
            ))}
          </div>
        </Card>

        <Dialog
          open={dialogSize !== null}
          onClose={() => setDialogSize(null)}
          size={dialogSize ?? 'md'}
          title={`Confirm action (${dialogSize ?? 'md'})`}
          footer={<><Button onClick={() => setDialogSize(null)}>Cancel</Button><Button variant="primary" onClick={() => { setDialogSize(null); toast('Published sheet', 'ok'); }}>Publish</Button></>}
        >
          Press Esc or click outside the dialog to close.
        </Dialog>
      </div>
    </div>
  );
}

export default function Kitchen() {
  return <ToastProvider><KitchenBody /></ToastProvider>;
}
