import React from 'react';
import {
  FileSpreadsheet,
  Package,
  PackagePlus,
  Plus,
  Smartphone
} from 'lucide-react';
import { MotherBox, ProductMaster } from '../../types';
import { Badge, Button, Card, Field, Input, Select } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface Actor1HeaderAndConfigProps {
  t: Record<string, any>;
  viewMode: 'creation' | 'history';
  setViewMode: (mode: 'creation' | 'history') => void;
  boxes: MotherBox[];
  onOpenQuickPack: () => void;
  onOpenMobileTerminal: () => void;
  products: ProductMaster[];
  selectedProductId: string;
  onProductChange: (id: string) => void;
  productionDate: string;
  setProductionDate: (date: string) => void;
  currentProduct?: ProductMaster;
  boxCapacity: number;
  productionShift: string;
  operatorName: string;
}

export const Actor1Header: React.FC<Pick<
  Actor1HeaderAndConfigProps,
  't' | 'viewMode' | 'setViewMode' | 'boxes' | 'onOpenQuickPack' | 'onOpenMobileTerminal'
>> = ({ t, viewMode, setViewMode, boxes, onOpenQuickPack, onOpenMobileTerminal }) => (
  <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
        <Package className="w-5 h-5" />
      </div>
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone="info">{t.actor1Badge}</Badge>
          <h2 className="text-base font-semibold text-ink">{t.actor1Title}</h2>
        </div>
        <p className="text-xs text-ink-muted mt-0.5">{t.actor1Subtitle}</p>
      </div>
    </div>

    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
        <button
          type="button"
          onClick={() => setViewMode('creation')}
          className={cx(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer',
            viewMode === 'creation' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
          )}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Packaging &amp; scanning</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('history')}
          className={cx(
            'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer',
            viewMode === 'history' ? 'bg-brand-tint text-brand-ink font-semibold' : 'text-ink-muted hover:text-ink'
          )}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Box inventory ({boxes.length})</span>
        </button>
      </div>

      <Button
        variant="secondary"
        size="sm"
        icon={PackagePlus}
        onClick={onOpenQuickPack}
        title="Fast single-screen box creation"
      >
        Quick pack box
      </Button>

      <Button
        variant="secondary"
        size="sm"
        icon={Smartphone}
        onClick={onOpenMobileTerminal}
        title="Handheld scanner terminal"
      >
        Mobile / Tab mode
      </Button>
    </div>
  </Card>
);

export const Actor1ProductConfigCard: React.FC<Pick<
  Actor1HeaderAndConfigProps,
  | 't'
  | 'products'
  | 'selectedProductId'
  | 'onProductChange'
  | 'productionDate'
  | 'setProductionDate'
  | 'currentProduct'
  | 'boxCapacity'
  | 'productionShift'
  | 'operatorName'
>> = ({
  t,
  products,
  selectedProductId,
  onProductChange,
  productionDate,
  setProductionDate,
  currentProduct,
  boxCapacity,
  productionShift,
  operatorName
}) => (
  <Card className="space-y-4">
    <h3 className="text-sm font-semibold text-ink">{t.actor1SelectProduct}</h3>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Field label={t.actor1SelectProduct} required className="md:col-span-2">
        <Select value={selectedProductId} onChange={(e) => onProductChange(e.target.value)}>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.partNumber}) — {p.boxCapacity} {t.actor1Pieces}/box
            </option>
          ))}
        </Select>
      </Field>

      <Field label={t.actor1ProdDate} required>
        <Input
          type="date"
          value={productionDate}
          onChange={(e) => setProductionDate(e.target.value)}
        />
      </Field>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-3 border-t border-line">
      <div>
        <span className="text-ink-muted block">Part number</span>
        <span className="font-code font-semibold text-ink">{currentProduct?.partNumber}</span>
      </div>
      <div>
        <span className="text-ink-muted block">Master box capacity</span>
        <span className="font-semibold text-brand-ink tabular-nums">{boxCapacity} units per box</span>
      </div>
      <div>
        <span className="text-ink-muted block">Shift &amp; operator</span>
        <span className="font-medium text-ink">
          {productionShift} · {operatorName}
        </span>
      </div>
    </div>
  </Card>
);
