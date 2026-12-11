import React, { useState, useEffect, useCallback } from 'react';
import { VendorBuyerItem } from '../../types';
import vendorBuyerService, {
  VendorBuyerDTO,
  VendorBuyerCreatePayload,
  VendorBuyerUpdatePayload,
  VendorBuyerUploadResponse
} from '../../services/vendorBuyerService';
import componentService, { ComponentDTO } from '../../services/componentService';
import { ApiError } from '../../services/api';

function dtoToFrontend(dto: VendorBuyerDTO): VendorBuyerItem {
  return {
    id: String(dto.id),
    vendorCode: dto.vendor_code,
    vendorName: dto.vendor_name,
    buyerName: dto.buyer_name,
    buyerEmail: dto.buyer_email || '',
    buyerPhone: dto.buyer_phone || '',
    category: dto.category || 'RM',
    suppliedComponents: dto.supplied_components || [],
    leadTimeDays: dto.lead_time_days || 7,
    city: dto.city || '',
    gstNo: dto.gst_no || ''
  };
}

export interface VendorBuyerFormState {
  vendor_code: string;
  vendor_name: string;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  category: 'RM' | 'PM';
  lead_time_days: number;
  city: string;
  gst_no: string;
  is_active: boolean;
  supplied_components: string[];
}

export function useVendorBuyerManager(params: {
  vendorBuyers: VendorBuyerItem[];
  onUpdateVendorBuyers: (items: VendorBuyerItem[]) => void;
}) {
  const { vendorBuyers, onUpdateVendorBuyers } = params;

  const [apiData, setApiData] = useState<VendorBuyerDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [componentOptions, setComponentOptions] = useState<ComponentDTO[]>([]);
  const [componentSearchTerm, setComponentSearchTerm] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [buyerFilter, setBuyerFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'RM' | 'PM'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VendorBuyerDTO | null>(null);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<VendorBuyerUploadResponse | null>(null);

  const [formData, setFormData] = useState<VendorBuyerFormState>({
    vendor_code: '',
    vendor_name: '',
    buyer_name: '',
    buyer_email: '',
    buyer_phone: '',
    category: 'RM',
    lead_time_days: 7,
    city: '',
    gst_no: '',
    is_active: true,
    supplied_components: []
  });

  const [rawComponentsInput, setRawComponentsInput] = useState('');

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

  useEffect(() => {
    componentService.listAll().then(setComponentOptions).catch(() => {});
  }, []);

  const fetchVendorBuyers = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string> = { page: String(page) };
      if (searchTerm.trim()) filters.search = searchTerm.trim();
      if (buyerFilter !== 'ALL') filters.buyer_name = buyerFilter;
      if (categoryFilter !== 'ALL') filters.category = categoryFilter;
      if (statusFilter === 'ACTIVE') filters.is_active = 'true';
      if (statusFilter === 'INACTIVE') filters.is_active = 'false';

      const res = await vendorBuyerService.list(filters);
      setApiData(res.results);
      setTotalCount(res.count);
      setCurrentPage(page);
      setTotalPages(Math.ceil(res.count / 50) || 1);

      if (res.results.length > 0) {
        onUpdateVendorBuyers(res.results.map(dtoToFrontend));
      }
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.status === 0) {
        setError('Cannot connect to backend (is Django server running on port 8000?). Showing local data.');
      } else {
        setError(apiErr.message || 'Failed to fetch vendor-buyer data');
      }
    } finally {
      setLoading(false);
    }
  }, [searchTerm, buyerFilter, categoryFilter, statusFilter, onUpdateVendorBuyers]);

  useEffect(() => {
    fetchVendorBuyers(1);
  }, [searchTerm, buyerFilter, categoryFilter, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayItems =
    apiData.length > 0 || !error
      ? apiData
      : vendorBuyers
          .filter((item) => {
            const matchesSearch =
              item.vendorCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
              item.vendorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
              item.buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
              item.suppliedComponents.some((c) => c.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesBuyer = buyerFilter === 'ALL' || item.buyerName === buyerFilter;
            const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
            return matchesSearch && matchesBuyer && matchesCategory;
          })
          .map((item, idx) => ({
            id: idx + 1,
            vendor_code: item.vendorCode,
            vendor_name: item.vendorName,
            buyer_name: item.buyerName,
            buyer_email: item.buyerEmail || '',
            buyer_phone: item.buyerPhone || '',
            category: item.category,
            lead_time_days: item.leadTimeDays,
            city: item.city || '',
            gst_no: item.gstNo || '',
            is_active: true,
            supplied_components: item.suppliedComponents,
            created_at: '',
            updated_at: ''
          } as VendorBuyerDTO));

  const uniqueBuyers = Array.from(
    new Set([...apiData.map((v) => v.buyer_name), ...vendorBuyers.map((v) => v.buyerName)])
  ).filter(Boolean).sort();

  const handleOpenModal = (item?: VendorBuyerDTO) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        vendor_code: item.vendor_code,
        vendor_name: item.vendor_name,
        buyer_name: item.buyer_name,
        buyer_email: item.buyer_email || '',
        buyer_phone: item.buyer_phone || '',
        category: item.category,
        lead_time_days: item.lead_time_days,
        city: item.city || '',
        gst_no: item.gst_no || '',
        is_active: item.is_active,
        supplied_components: [...item.supplied_components]
      });
      setRawComponentsInput('');
    } else {
      setEditingItem(null);
      setFormData({
        vendor_code: 'V-',
        vendor_name: '',
        buyer_name: '',
        buyer_email: '',
        buyer_phone: '',
        category: 'RM',
        lead_time_days: 7,
        city: '',
        gst_no: '',
        is_active: true,
        supplied_components: []
      });
      setRawComponentsInput('');
    }
    setComponentSearchTerm('');
    setIsAddModalOpen(true);
  };

  const handleAddComponentCode = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    if (!formData.supplied_components.includes(clean)) {
      setFormData((prev) => ({ ...prev, supplied_components: [...prev.supplied_components, clean] }));
    }
  };

  const handleRemoveComponentCode = (code: string) => {
    setFormData((prev) => ({
      ...prev,
      supplied_components: prev.supplied_components.filter((c) => c !== code)
    }));
  };

  const handleApplyRawComponents = () => {
    if (!rawComponentsInput.trim()) return;
    const codes = rawComponentsInput.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
    const merged = Array.from(new Set([...formData.supplied_components, ...codes]));
    setFormData((prev) => ({ ...prev, supplied_components: merged }));
    setRawComponentsInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vendor_code.trim()) { setError('Vendor Code is required.'); return; }
    if (!formData.vendor_name.trim()) { setError('Vendor Name is required.'); return; }
    if (!formData.buyer_name.trim()) { setError('Assigned Buyer Name is required.'); return; }
    if (formData.supplied_components.length === 0) { setError('Please select or specify at least one supplied component.'); return; }
    if (formData.lead_time_days <= 0) { setError('Lead time days must be greater than 0.'); return; }

    setSaving(true);
    setError(null);
    try {
      if (editingItem) {
        const payload: VendorBuyerUpdatePayload = {
          vendor_name: formData.vendor_name.trim(),
          buyer_name: formData.buyer_name.trim(),
          buyer_email: formData.buyer_email.trim(),
          buyer_phone: formData.buyer_phone.trim(),
          category: formData.category,
          lead_time_days: formData.lead_time_days,
          city: formData.city.trim(),
          gst_no: formData.gst_no.trim(),
          is_active: formData.is_active,
          supplied_components: formData.supplied_components
        };
        await vendorBuyerService.update(editingItem.id, payload);
        setSuccessMsg(`Vendor ${formData.vendor_code} updated successfully.`);
      } else {
        const payload: VendorBuyerCreatePayload = {
          vendor_code: formData.vendor_code.trim().toUpperCase(),
          vendor_name: formData.vendor_name.trim(),
          buyer_name: formData.buyer_name.trim(),
          buyer_email: formData.buyer_email.trim(),
          buyer_phone: formData.buyer_phone.trim(),
          category: formData.category,
          lead_time_days: formData.lead_time_days,
          city: formData.city.trim(),
          gst_no: formData.gst_no.trim(),
          is_active: formData.is_active,
          supplied_components: formData.supplied_components
        };
        await vendorBuyerService.create(payload);
        setSuccessMsg(`Vendor ${payload.vendor_code} created successfully.`);
      }
      setIsAddModalOpen(false);
      await fetchVendorBuyers(currentPage);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.detail) {
        if (typeof apiErr.detail === 'string') {
          setError(apiErr.detail);
        } else {
          setError(Object.entries(apiErr.detail).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | '));
        }
      } else {
        setError(apiErr.message || 'Failed to save vendor-buyer master.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: VendorBuyerDTO) => {
    if (!window.confirm(`Delete Vendor "${item.vendor_code} - ${item.vendor_name}"?`)) return;
    setError(null);
    try {
      await vendorBuyerService.delete(item.id);
      setSuccessMsg(`Vendor ${item.vendor_code} deleted successfully.`);
      await fetchVendorBuyers(currentPage);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      if (apiErr.status === 409) {
        setError(apiErr.message || `Cannot delete Vendor '${item.vendor_code}' because active delivery schedules or orders reference it.`);
      } else {
        setError(apiErr.message || 'Failed to delete vendor.');
      }
    }
  };

  const handleExportCSV = async () => {
    try {
      setLoading(true);
      const allVendors = await vendorBuyerService.listAll();
      const headers = ['Vendor Code', 'Vendor Name', 'Buyer Name', 'Buyer Email', 'Buyer Phone', 'Category', 'Lead Time (Days)', 'City', 'GST No', 'Is Active', 'Supplied Component Codes'];
      const rows = allVendors.map((v) => [
        `"${v.vendor_code}"`,
        `"${v.vendor_name.replace(/"/g, '""')}"`,
        `"${v.buyer_name.replace(/"/g, '""')}"`,
        `"${v.buyer_email || ''}"`,
        `"${v.buyer_phone || ''}"`,
        `"${v.category}"`,
        v.lead_time_days,
        `"${(v.city || '').replace(/"/g, '""')}"`,
        `"${v.gst_no || ''}"`,
        v.is_active ? 'Active' : 'Inactive',
        `"${(v.supplied_components || []).join('; ')}"`
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Vendor_Buyer_Master_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      setSuccessMsg(`Exported ${allVendors.length} records to CSV.`);
    } catch {
      setError('Failed to export vendor-buyer CSV.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = ['Vendor Code', 'Vendor Name', 'Buyer Name', 'Buyer Email', 'Buyer Phone', 'Category', 'Lead Time (Days)', 'City', 'GST No', 'Supplied Component Codes'];
    const sampleRows = [
      'V-1001,"PLASTI-PACK INDUSTRIES","Arun Kumar",arun.k@acme.com,"+91 98765 43210",PM,7,"Pune","27AAACP1234A1Z5","1.02345.01.0; 1.02345.02.0"',
      'V-1002,"SUPREME PETROCHEM LTD","Neha Sharma",neha.s@acme.com,"+91 98765 43211",RM,14,"Mumbai","27AABCS5678B1Z2","2.01234.05.0"',
      'V-1003,"CHEM-TECH SPECIALTIES","Rajesh Patel",rajesh.p@acme.com,"+91 98765 43212",RM,10,"Vadodara","24AAACR1234F1Z3","3.05678.01.0"'
    ];
    const csvContent = [headers.join(','), ...sampleRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Vendor_Buyer_Upload_Template.csv';
    link.click();
  };

  const handleUploadCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) { setError('Please choose a valid CSV file to upload.'); return; }
    setUploading(true);
    setUploadResult(null);
    setError(null);
    try {
      const res = await vendorBuyerService.uploadCSV(uploadFile);
      setUploadResult(res);
      setSuccessMsg(res.message);
      fetchVendorBuyers(1);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to upload Vendor & Buyer CSV.');
    } finally {
      setUploading(false);
    }
  };

  const filteredComponentOptions = componentOptions
    .filter(
      (c) =>
        c.component_code.toLowerCase().includes(componentSearchTerm.toLowerCase()) ||
        c.component_description.toLowerCase().includes(componentSearchTerm.toLowerCase())
    )
    .slice(0, 10);

  return {
    loading,
    saving,
    error,
    setError,
    successMsg,
    setSuccessMsg,
    currentPage,
    totalPages,
    totalCount,
    displayItems,
    uniqueBuyers,
    searchTerm,
    setSearchTerm,
    buyerFilter,
    setBuyerFilter,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    isAddModalOpen,
    setIsAddModalOpen,
    editingItem,
    isUploadModalOpen,
    setIsUploadModalOpen,
    uploadFile,
    setUploadFile,
    uploading,
    uploadResult,
    setUploadResult,
    formData,
    setFormData,
    rawComponentsInput,
    setRawComponentsInput,
    componentSearchTerm,
    setComponentSearchTerm,
    filteredComponentOptions,
    fetchVendorBuyers,
    handleOpenModal,
    handleAddComponentCode,
    handleRemoveComponentCode,
    handleApplyRawComponents,
    handleSave,
    handleDelete,
    handleExportCSV,
    handleDownloadTemplate,
    handleUploadCSV
  };
}
