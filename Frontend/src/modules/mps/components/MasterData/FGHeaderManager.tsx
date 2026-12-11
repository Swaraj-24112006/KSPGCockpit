import React, { useState, useEffect, useCallback } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Download,
  AlertCircle,
  Loader2,
  RefreshCw,
  XCircle,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import fgHeaderService, {
  FGHeaderDTO,
  FGHeaderCreatePayload,
  FGHeaderUpdatePayload
} from '../../services/fgHeaderService';
import { ApiError } from '../../services/api';
import { FGHeaderFormModal, FGHeaderFormState } from './FGHeaderFormModal';
import { FGHeaderTable } from './FGHeaderTable';

export const FGHeaderManager: React.FC = () => {
  const [data, setData] = useState<FGHeaderDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHeader, setEditingHeader] = useState<FGHeaderDTO | null>(null);

  const [formData, setFormData] = useState<FGHeaderFormState>({
    fg_code: '',
    fg_description: '',
    mini_factory: 'MF-1',
    line: 'Line-1',
    customer_segment: 'OEM',
    unit_price_inr: 0,
    active_bom_version: 'v1',
    uom: 'PC',
    is_active: true
  });

  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  useEffect(() => {
    if (warningMsg) {
      const t = setTimeout(() => setWarningMsg(null), 8000);
      return () => clearTimeout(t);
    }
  }, [warningMsg]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(t);
    }
  }, [error]);

  const fetchHeaders = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string> = { page: String(page) };
      if (searchTerm.trim()) filters.search = searchTerm.trim();
      if (statusFilter === 'ACTIVE') filters.is_active = 'true';
      if (statusFilter === 'INACTIVE') filters.is_active = 'false';

      const res = await fgHeaderService.list(filters);
      setData(res.results);
      setTotalCount(res.count);
      setCurrentPage(res.current_page || page);
      setTotalPages(res.total_pages || 1);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to fetch Finished Goods headers from backend.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    fetchHeaders(1);
  }, [searchTerm, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenModal = (item?: FGHeaderDTO) => {
    if (item) {
      setEditingHeader(item);
      setFormData({
        fg_code: item.fg_code,
        fg_description: item.fg_description,
        mini_factory: item.mini_factory || 'MF-1',
        line: item.line || 'Line-1',
        customer_segment: item.customer_segment || 'OEM',
        unit_price_inr: Number(item.unit_price_inr) || 0,
        active_bom_version: item.active_bom_version || 'v1',
        uom: item.uom || 'PC',
        is_active: item.is_active
      });
    } else {
      setEditingHeader(null);
      setFormData({
        fg_code: '7',
        fg_description: '',
        mini_factory: 'MF-1',
        line: 'Line-1',
        customer_segment: 'OEM',
        unit_price_inr: 0,
        active_bom_version: 'v1',
        uom: 'PC',
        is_active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fg_code.trim()) {
      setError('FG Code is required.');
      return;
    }
    if (!formData.fg_code.trim().startsWith('7')) {
      setError('Finished Good code MUST start with prefix "7".');
      return;
    }
    if (!formData.fg_description.trim()) {
      setError('FG Description is required.');
      return;
    }
    if (formData.unit_price_inr < 0) {
      setError('Unit price cannot be negative.');
      return;
    }

    setSaving(true);
    setError(null);
    setWarningMsg(null);
    try {
      if (editingHeader) {
        const payload: FGHeaderUpdatePayload = {
          fg_description: formData.fg_description.trim(),
          mini_factory: formData.mini_factory,
          line: formData.line,
          customer_segment: formData.customer_segment,
          unit_price_inr: formData.unit_price_inr,
          active_bom_version: formData.active_bom_version.trim(),
          uom: formData.uom.trim(),
          is_active: formData.is_active
        };

        const res = await fgHeaderService.update(editingHeader.fg_code, payload);
        if (res.warning) {
          setWarningMsg(res.warning);
        }
        setSuccessMsg(`FG Header ${editingHeader.fg_code} updated successfully.`);
      } else {
        const payload: FGHeaderCreatePayload = {
          fg_code: formData.fg_code.trim().toUpperCase(),
          fg_description: formData.fg_description.trim(),
          mini_factory: formData.mini_factory,
          line: formData.line,
          customer_segment: formData.customer_segment,
          unit_price_inr: formData.unit_price_inr,
          active_bom_version: formData.active_bom_version.trim() || 'v1',
          uom: formData.uom.trim() || 'PC',
          is_active: formData.is_active
        };

        await fgHeaderService.create(payload);
        setSuccessMsg(`Finished Good ${payload.fg_code} created successfully.`);
      }

      setIsModalOpen(false);
      await fetchHeaders(currentPage);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.detail) {
        if (typeof apiErr.detail === 'string') {
          setError(apiErr.detail);
        } else {
          const detailMsg = Object.entries(apiErr.detail)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join(' | ');
          setError(detailMsg);
        }
      } else {
        setError(apiErr.message || 'Failed to save Finished Good header.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (header: FGHeaderDTO) => {
    if (!window.confirm(`Delete Finished Good "${header.fg_code} - ${header.fg_description}"?`)) {
      return;
    }
    setError(null);
    try {
      await fgHeaderService.delete(header.fg_code);
      setSuccessMsg(`Finished Good ${header.fg_code} deleted successfully.`);
      await fetchHeaders(currentPage);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.status === 409) {
        setError(
          apiErr.message ||
            `Cannot delete FG '${header.fg_code}' because active monthly plan rows reference this finished good.`
        );
      } else {
        setError(apiErr.message || 'Failed to delete Finished Good header.');
      }
    }
  };

  const handleExportCSV = async () => {
    try {
      setLoading(true);
      const allHeaders = await fgHeaderService.listAll();
      const headers = ['FG Code', 'FG Description', 'Active BOM Version', 'UOM', 'Is Active'];
      const rows = allHeaders.map((h) => [
        `"${h.fg_code}"`,
        `"${h.fg_description.replace(/"/g, '""')}"`,
        `"${h.active_bom_version}"`,
        `"${h.uom}"`,
        h.is_active ? 'Active' : 'Inactive'
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `FG_Header_Master_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      setSuccessMsg(`Exported ${allHeaders.length} FG Headers to CSV.`);
    } catch {
      setError('Failed to export FG Header CSV.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-700">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      )}

      {warningMsg && (
        <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600" />
            <span>{warningMsg}</span>
          </div>
          <button onClick={() => setWarningMsg(null)} className="text-amber-400 hover:text-amber-700">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-700">
            <XCircle className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Finished Goods (FG) Header Master</h1>
            <p className="text-sm text-slate-500">
              Manage parent finished goods, active BOM versions, and operational status
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchHeaders(currentPage)}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
            title="Refresh FG headers from database"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            Refresh
          </button>

          <button
            onClick={handleExportCSV}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>

          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Finished Good
          </button>
        </div>
      </div>

      {/* Toolbar / Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 min-w-[280px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search FG code (7...), description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  statusFilter === status
                    ? `bg-white ${status === 'ACTIVE' ? 'text-emerald-700' : status === 'INACTIVE' ? 'text-rose-700' : 'text-slate-900'} shadow-sm`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status === 'ALL' ? 'All' : status === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />}
          <span>
            Total <strong className="text-slate-900">{totalCount}</strong> Finished Goods registered
          </span>
        </div>
      </div>

      <FGHeaderTable
        data={data}
        loading={loading}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onFetchPage={fetchHeaders}
        onEdit={handleOpenModal}
        onDelete={handleDelete}
      />

      <FGHeaderFormModal
        isOpen={isModalOpen}
        editingHeader={editingHeader}
        formData={formData}
        setFormData={setFormData}
        saving={saving}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSave}
      />
    </div>
  );
};

export default FGHeaderManager;
