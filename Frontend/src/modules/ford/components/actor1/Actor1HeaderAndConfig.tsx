import React from 'react';
import {
  Calendar,
  FileSpreadsheet,
  Package,
  PackagePlus,
  Plus,
  Smartphone
} from 'lucide-react';
import { MotherBox, ProductMaster } from '../../types';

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
  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div className="flex items-start gap-3.5">
      <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
        <Package className="w-6 h-6" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800">
            {t.actor1Badge}
          </span>
          <h2 className="text-lg font-bold text-slate-900">
            {t.actor1Title}
          </h2>
        </div>
        <p className="text-xs text-slate-500 mt-0.5">
          {t.actor1Subtitle}
        </p>
      </div>
    </div>

    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
        <button
          onClick={() => setViewMode('creation')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            viewMode === 'creation'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>Packaging & Scanning (Creation View)</span>
        </button>
        <button
          onClick={() => setViewMode('history')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg transition-all ${
            viewMode === 'history'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Box Inventory ({boxes.length}) (Tabular View)</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenQuickPack}
        className="px-3 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
        title="Fast single-screen box creation"
      >
        <PackagePlus className="w-4 h-4 text-blue-600" />
        <span>+ Quick Pack Box</span>
      </button>

      <button
        type="button"
        onClick={onOpenMobileTerminal}
        className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
        title="Handheld scanner terminal"
      >
        <Smartphone className="w-4 h-4 text-emerald-600" />
        <span>📱 Mobile / Tab Mode</span>
      </button>
    </div>
  </div>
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
  <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4">
    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
      {t.actor1SelectProduct}
    </h3>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      <div className="md:col-span-2">
        <label className="block text-slate-700 font-semibold mb-1">
          {t.actor1SelectProduct} *
        </label>
        <select
          value={selectedProductId}
          onChange={(e) => onProductChange(e.target.value)}
          className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.partNumber}) — {p.boxCapacity} {t.actor1Pieces}/box
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-slate-700 font-semibold mb-1 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{t.actor1ProdDate} *</span>
        </label>
        <input
          type="date"
          value={productionDate}
          onChange={(e) => setProductionDate(e.target.value)}
          className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
        />
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1 border-t border-slate-100">
      <div>
        <span className="text-slate-400 block text-xs">Part Number</span>
        <span className="font-mono font-bold text-slate-800 text-xs">
          {currentProduct?.partNumber}
        </span>
      </div>
      <div>
        <span className="text-slate-400 block text-xs">Master Box Capacity</span>
        <span className="font-bold text-blue-700 text-xs">
          {boxCapacity} Units per Box
        </span>
      </div>
      <div>
        <span className="text-slate-400 block text-xs">Shift & Operator</span>
        <span className="font-medium text-slate-700 text-xs">
          {productionShift} • {operatorName}
        </span>
      </div>
    </div>
  </div>
);
