import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Download,
  RefreshCw,
  Package
} from 'lucide-react';
import componentService, {
  ComponentDTO,
  ComponentCreatePayload,
  ComponentUpdatePayload
} from '../../services/componentService';
import { ApiError } from '../../services/api';
import { Banner, Button, Card, Input, Spinner } from '../../../../ui';
import { ComponentFormModal, ComponentFormState } from './ComponentFormModal';
import { ComponentTable } from './ComponentTable';

export const ComponentManager: React.FC = () => {
  const [data, setData] = useState<ComponentDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'RM' | 'PM'>('ALL');
  const [commonFilter, setCommonFilter] = useState<'ALL' | 'COMMON' | 'SINGLE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentDTO | null>(null);

  const [formData, setFormData] = useState<ComponentFormState>({
    component_code: '',
    component_description: '',
    category: 'RM',
    uom: 'PC',
    default_storage_location: 'SL01',
    safety_stock: 0,
    is_critical: false,
    is_active: true
  });

  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(t);
    }
  }, [error]);

  const fetchComponents = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string> = { page: String(page) };
      if (searchTerm.trim()) filters.search = searchTerm.trim();
      if (categoryFilter !== 'ALL') filters.category = categoryFilter;
      if (commonFilter === 'COMMON') filters.is_common_part = 'true';
      if (commonFilter === 'SINGLE') filters.is_common_part = 'false';
      if (statusFilter === 'ACTIVE') filters.is_active = 'true';
      if (statusFilter === 'INACTIVE') filters.is_active = 'false';

      const res = await componentService.list(filters);
      setData(res.results);
      setTotalCount(res.count);
      setCurrentPage(res.current_page || page);
      setTotalPages(res.total_pages || 1);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to fetch RM/PM components from backend.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, categoryFilter, commonFilter, statusFilter]);

  useEffect(() => {
    fetchComponents(1);
  }, [searchTerm, categoryFilter, commonFilter, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleOpenModal = (item?: ComponentDTO) => {
    if (item) {
      setEditingComponent(item);
      setFormData({
        component_code: item.component_code,
        component_description: item.component_description,
        category: item.category || 'RM',
        uom: item.uom || 'PC',
        default_storage_location: item.default_storage_location || 'SL01',
        safety_stock: Number(item.safety_stock) || 0,
        is_critical: item.is_critical,
        is_active: item.is_active
      });
    } else {
      setEditingComponent(null);
      setFormData({
        component_code: '',
        component_description: '',
        category: 'RM',
        uom: 'PC',
        default_storage_location: 'SL01',
        safety_stock: 0,
        is_critical: false,
        is_active: true
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.component_code.trim()) {
      setError('Component Code is required.');
      return;
    }
    if (formData.component_code.trim().startsWith('7')) {
      setError("Component code cannot start with '7' (prefix '7' is reserved for Finished Goods).");
      return;
    }
    if (!formData.component_description.trim()) {
      setError('Component Description is required.');
      return;
    }
    if (formData.safety_stock < 0) {
      setError('Safety stock cannot be negative.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (editingComponent) {
        const payload: ComponentUpdatePayload = {
          component_description: formData.component_description.trim(),
          category: formData.category,
          uom: formData.uom.trim(),
          default_storage_location: formData.default_storage_location.trim(),
          safety_stock: formData.safety_stock,
          is_critical: formData.is_critical,
          is_active: formData.is_active
        };

        await componentService.update(editingComponent.component_code, payload);
        setSuccessMsg(`Component ${editingComponent.component_code} updated successfully.`);
      } else {
        const payload: ComponentCreatePayload = {
          component_code: formData.component_code.trim().toUpperCase(),
          component_description: formData.component_description.trim(),
          category: formData.category,
          uom: formData.uom.trim() || 'PC',
          default_storage_location: formData.default_storage_location.trim() || 'SL01',
          safety_stock: formData.safety_stock,
          is_critical: formData.is_critical,
          is_active: formData.is_active
        };

        await componentService.create(payload);
        setSuccessMsg(`Component ${payload.component_code} created successfully.`);
      }

      setIsModalOpen(false);
      await fetchComponents(currentPage);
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
        setError(apiErr.message || 'Failed to save RM/PM component.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (comp: ComponentDTO) => {
    if (!window.confirm(`Delete Component "${comp.component_code} - ${comp.component_description}"?`)) {
      return;
    }
    setError(null);
    try {
      await componentService.delete(comp.component_code);
      setSuccessMsg(`Component ${comp.component_code} deleted successfully.`);
      await fetchComponents(currentPage);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.status === 409) {
        setError(
          apiErr.message ||
            `Cannot delete Component '${comp.component_code}' because it is actively referenced by one or more Bills of Materials (BOM).`
        );
      } else {
        setError(apiErr.message || 'Failed to delete component.');
      }
    }
  };

  const handleExportCSV = async () => {
    try {
      setLoading(true);
      const allComps = await componentService.listAll();
      const headers = [
        'Component Code',
        'Component Description',
        'Category',
        'UOM',
        'Is Common Part',
        'Shared in FGs Count',
        'Is Active'
      ];
      const rows = allComps.map((c) => [
        `"${c.component_code}"`,
        `"${c.component_description.replace(/"/g, '""')}"`,
        `"${c.category}"`,
        `"${c.uom}"`,
        c.is_common_part ? 'Yes' : 'No',
        c.shared_in_fgs_count,
        c.is_active ? 'Active' : 'Inactive'
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Component_Master_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      setSuccessMsg(`Exported ${allComps.length} Components to CSV.`);
    } catch {
      setError('Failed to export Component Master CSV.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <Banner
          tone="danger"
          action={
            <Button variant="ghost" size="sm" onClick={() => setError(null)}>
              Dismiss
            </Button>
          }
        >
          {error}
        </Banner>
      )}

      {successMsg && (
        <Banner
          tone="ok"
          action={
            <Button variant="ghost" size="sm" onClick={() => setSuccessMsg(null)}>
              Dismiss
            </Button>
          }
        >
          {successMsg}
        </Banner>
      )}

      {/* Header Banner */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">RM &amp; PM Component Master</h2>
              <p className="text-xs text-ink-muted">
                Master catalog for raw materials and packaging items, common part tracking, and operational status
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={loading}
              onClick={() => fetchComponents(currentPage)}
              title="Refresh components from database"
            >
              Refresh
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={handleExportCSV}
              disabled={loading}
            >
              Export CSV
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenModal()}
            >
              Add component
            </Button>
          </div>
        </div>
      </Card>

      {/* Toolbar / Filters */}
      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                type="text"
                placeholder="Search component code, description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              {(['ALL', 'RM', 'PM'] as const).map((cat) => (
                <Button
                  key={cat}
                  variant={categoryFilter === cat ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat === 'ALL' ? 'All types' : cat}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              <Button
                variant={commonFilter === 'ALL' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCommonFilter('ALL')}
              >
                All usages
              </Button>
              <Button
                variant={commonFilter === 'COMMON' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCommonFilter('COMMON')}
                title="Parts consumed by 2 or more Finished Goods"
              >
                Common parts
              </Button>
            </div>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                >
                  {status === 'ALL' ? 'All' : status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Button>
              ))}
            </div>
          </div>

          <div className="text-xs font-medium text-ink-muted flex items-center gap-2">
            {loading && <Spinner size="sm" />}
            <span>
              Total <strong className="text-ink tabular-nums">{totalCount}</strong> components registered
            </span>
          </div>
        </div>
      </Card>

      <ComponentTable
        data={data}
        loading={loading}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onFetchPage={fetchComponents}
        onEdit={handleOpenModal}
        onDelete={handleDelete}
      />

      <ComponentFormModal
        isOpen={isModalOpen}
        editingComponent={editingComponent}
        formData={formData}
        setFormData={setFormData}
        saving={saving}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSave}
      />
    </div>
  );
};

export default ComponentManager;
