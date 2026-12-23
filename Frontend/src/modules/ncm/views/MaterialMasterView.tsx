import React, { useMemo, useState } from 'react';
import {
  Database,
  MapPin,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Table,
  TableEmpty,
  Td,
  Textarea,
  Th,
  Tr,
} from '../../../ui';
import { ncmClient } from '../api/ncmClient';
import { useNcmApi } from '../context/NcmApiContext';
import type {
  MaterialBulkImportReportDto,
  MaterialMasterItemDto,
  ProductCategory,
} from '../types';

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Power Electronics & Inverters',
  'Stator & Rotor Powertrain',
  'Battery Packs & Busbars',
  'Transmission & E-Axle Gearboxes',
  'Structural Castings & Endplates',
];

export const MaterialMasterView: React.FC = () => {
  const { ncmMe, materials, lines, locations, refreshMasterdata } = useNcmApi();
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importReport, setImportReport] =
    useState<MaterialBulkImportReportDto | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [materialCode, setMaterialCode] = useState('');
  const [materialDescription, setMaterialDescription] = useState('');
  const [productCategory, setProductCategory] = useState<ProductCategory>(
    PRODUCT_CATEGORIES[0]
  );
  const [defaultLineId, setDefaultLineId] = useState(lines[0]?.line_id || 'MF-01');
  const [defaultLoc, setDefaultLoc] = useState(
    locations[0]?.name || 'Quarantine Bay A1'
  );
  const [uom, setUom] = useState<'EA' | 'SET' | 'ASY' | 'PNL'>('EA');
  const [standardCost, setStandardCost] = useState('150.00');

  const [newLocName, setNewLocName] = useState('');
  const [csvContent, setCsvContent] = useState(
    'material_code,material_description,product_category,default_line_id,default_quarantine_location,uom,standard_cost_usd\n'
  );
  const [showImportPanel, setShowImportPanel] = useState(false);

  const canWrite = ncmMe?.ncm_role === 'ncm_coordinator';

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.material_code.toLowerCase().includes(q) ||
        m.material_description.toLowerCase().includes(q) ||
        m.product_category.toLowerCase().includes(q)
    );
  }, [materials, search]);

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await ncmClient.createMaterial({
        material_code: materialCode.trim(),
        material_description: materialDescription.trim(),
        product_category: productCategory,
        default_line_id: defaultLineId,
        default_quarantine_location: defaultLoc,
        uom,
        standard_cost_usd: standardCost,
      });
      setMaterialCode('');
      setMaterialDescription('');
      setShowAddForm(false);
      await refreshMasterdata();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create material');
    }
  };

  const handleSoftDelete = async (m: MaterialMasterItemDto) => {
    setErrorMsg(null);
    try {
      await ncmClient.deleteMaterial(m.id);
      await refreshMasterdata();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim()) return;
    setErrorMsg(null);
    try {
      await ncmClient.createLocation(newLocName.trim());
      setNewLocName('');
      await refreshMasterdata();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add location');
    }
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const report = await ncmClient.bulkImportMaterials(csvContent, true);
      setImportReport(report);
      await refreshMasterdata();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV import failed');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Material & quarantine location master"
        description={
          canWrite
            ? 'Plant-scoped part catalog, default quarantine bays, and CSV bulk onboarding.'
            : 'Read-only material details and quarantine locations for inward and outward scanning.'
        }
        actions={
          canWrite ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={() => setShowImportPanel((v) => !v)}
              >
                Bulk CSV import
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => setShowAddForm((v) => !v)}
              >
                Add material
              </Button>
            </div>
          ) : undefined
        }
      />

      {errorMsg && (
        <Banner tone="danger" title="Masterdata error">
          {errorMsg}
        </Banner>
      )}

      {showImportPanel && canWrite && (
        <Card>
          <form onSubmit={handleCsvImport} className="space-y-3">
            <div className="text-sm font-semibold text-ink">CSV bulk material import</div>
            <Field label="CSV payload" hint="Include the header row followed by one material per line.">
              <Textarea
                rows={5}
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
                className="font-code text-xs"
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowImportPanel(false)}>
                Close
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Run import
              </Button>
            </div>

            {importReport && (
              <div className="p-3 rounded-md bg-sunken border border-line text-xs space-y-1.5">
                <div className="font-semibold text-ink">
                  Rows: {importReport.total_rows} · Created: {importReport.created_count} ·
                  Updated: {importReport.updated_count} · Errors: {importReport.error_count}
                </div>
                {importReport.results
                  .filter((r) => r.status === 'error')
                  .map((r) => (
                    <div key={r.row} className="text-xs text-danger-ink">
                      Row {r.row} ({r.material_code}): {JSON.stringify(r.errors)}
                    </div>
                  ))}
              </div>
            )}
          </form>
        </Card>
      )}

      {showAddForm && canWrite && (
        <Card>
          <form
            onSubmit={handleCreateMaterial}
            className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
          >
            <Field label="Material / part code" required>
              <Input
                type="text"
                required
                value={materialCode}
                onChange={(e) => setMaterialCode(e.target.value)}
                placeholder="PN-INV-800V"
              />
            </Field>
            <Field label="Description" required className="md:col-span-2">
              <Input
                type="text"
                required
                value={materialDescription}
                onChange={(e) => setMaterialDescription(e.target.value)}
                placeholder="800V SiC Traction Inverter Module"
              />
            </Field>
            <Field label="Product category">
              <Select
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value as ProductCategory)}
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Default line">
              <Select
                value={defaultLineId}
                onChange={(e) => setDefaultLineId(e.target.value)}
              >
                {lines.map((l) => (
                  <option key={l.line_id} value={l.line_id}>
                    {l.line_id} — {l.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Default quarantine bay" required>
              <Input
                type="text"
                required
                value={defaultLoc}
                onChange={(e) => setDefaultLoc(e.target.value)}
              />
            </Field>
            <Field label="Unit of measure">
              <Select
                value={uom}
                onChange={(e) => setUom(e.target.value as 'EA' | 'SET' | 'ASY' | 'PNL')}
              >
                <option value="EA">EA</option>
                <option value="SET">SET</option>
                <option value="ASY">ASY</option>
                <option value="PNL">PNL</option>
              </Select>
            </Field>
            <Field label="Standard cost (USD)" required>
              <Input
                type="number"
                step="0.01"
                required
                value={standardCost}
                onChange={(e) => setStandardCost(e.target.value)}
              />
            </Field>
            <div className="flex items-end justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save material
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Database className="w-4 h-4 text-brand shrink-0" />
              <span>Material catalog ({filteredMaterials.length})</span>
            </div>
            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter materials..."
                className="pl-8 h-8"
                aria-label="Filter materials"
              />
            </div>
          </div>

          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Description</Th>
                <Th>Default line / bay</Th>
                <Th numeric>Cost (USD)</Th>
                {canWrite && <Th className="text-right">Action</Th>}
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.map((m) => (
                <Tr key={m.id}>
                  <Td>
                    <span className="font-code text-xs font-semibold text-brand-ink">
                      {m.material_code}
                    </span>
                  </Td>
                  <Td>
                    <div className="text-xs font-semibold text-ink">
                      {m.material_description}
                    </div>
                    <div className="text-xs text-ink-muted">{m.product_category}</div>
                  </Td>
                  <Td>
                    <span className="text-xs text-ink">
                      {m.default_line_id} · {m.default_quarantine_location}
                    </span>
                  </Td>
                  <Td numeric>
                    <span className="font-code text-xs text-ink">
                      ${m.standard_cost_usd}
                    </span>
                  </Td>
                  {canWrite && (
                    <Td className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Trash2}
                        onClick={() => void handleSoftDelete(m)}
                        title="Deactivate material"
                        aria-label={`Deactivate ${m.material_code}`}
                      />
                    </Td>
                  )}
                </Tr>
              ))}
              {filteredMaterials.length === 0 && (
                <TableEmpty colSpan={canWrite ? 5 : 4}>
                  <EmptyState
                    title="No matching materials"
                    body="Clear the search filter or add a new material record."
                  />
                </TableEmpty>
              )}
            </tbody>
          </Table>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MapPin className="w-4 h-4 text-brand shrink-0" />
            <span>Quarantine bays ({locations.length})</span>
          </div>
          {canWrite && (
            <form onSubmit={handleCreateLocation} className="flex gap-2">
              <Input
                type="text"
                value={newLocName}
                onChange={(e) => setNewLocName(e.target.value)}
                placeholder="New bay name..."
                className="flex-1 h-8"
                aria-label="New quarantine bay name"
              />
              <Button type="submit" variant="primary" size="sm">
                Add
              </Button>
            </form>
          )}
          <div className="space-y-1.5 max-h-80 overflow-y-auto">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className="px-3 py-2 rounded-md bg-sunken border border-line flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-ink">{loc.name}</span>
                {loc.code && (
                  <Badge tone="neutral">
                    <span className="font-code">{loc.code}</span>
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
