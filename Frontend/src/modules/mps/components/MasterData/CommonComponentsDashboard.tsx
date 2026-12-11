import React, { useState, useEffect } from 'react';
import {
  Share2,
  Search,
  Download,
  RefreshCw,
  Boxes
} from 'lucide-react';
import bomService, { CommonComponentItem } from '../../services/bomService';
import { ApiError } from '../../services/api';
import { Badge, Banner, Button, Card, EmptyState, Input, Spinner, Stat } from '../../../../ui';

export const CommonComponentsDashboard: React.FC = () => {
  const [data, setData] = useState<CommonComponentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'RM' | 'PM'>('ALL');
  const [expandedCode, setExpandedCode] = useState<string | null>(null);

  const fetchCommonComponents = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await bomService.getCommonComponents();
      setData(items);
      if (items.length > 0 && !expandedCode) {
        setExpandedCode(items[0].component_code);
      }
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Failed to fetch common components data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommonComponents();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredItems = data.filter((c) => {
    const matchesSearch =
      c.component_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.component_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.consuming_fgs.some(
        (fg) =>
          fg.fg_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          fg.fg_description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    const matchesCategory = categoryFilter === 'ALL' || c.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const totalCommonParts = data.length;
  const criticalCommonCount = data.filter((c) => c.is_critical).length;
  const maxShared = data.length > 0 ? Math.max(...data.map((c) => c.shared_in_fgs_count)) : 0;

  const handleExportCSV = () => {
    const headers = [
      'Component Code',
      'Component Description',
      'Category',
      'UOM',
      'Shared in FGs Count',
      'Safety Stock',
      'Is Critical',
      'Consuming FG Codes',
      'Consuming FG Descriptions'
    ];
    const rows = filteredItems.map((c) => [
      `"${c.component_code}"`,
      `"${c.component_description.replace(/"/g, '""')}"`,
      `"${c.category}"`,
      `"${c.uom}"`,
      c.shared_in_fgs_count,
      c.safety_stock,
      c.is_critical ? 'Yes' : 'No',
      `"${c.consuming_fgs.map((fg) => fg.fg_code).join('; ')}"`,
      `"${c.consuming_fgs.map((fg) => fg.fg_description.replace(/"/g, '""')).join('; ')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Common_Components_Matrix_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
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

      {/* Header Banner */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Share2 className="w-5 h-5 text-brand shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">Common Components Matrix</h2>
              <p className="text-xs text-ink-muted">
                Cross-model parts shared between 2 or more Finished Goods — high supply impact &amp; disruption risk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              loading={loading}
              onClick={fetchCommonComponents}
              title="Refresh common components"
            >
              Refresh
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={Download}
              onClick={handleExportCSV}
              disabled={filteredItems.length === 0}
            >
              Export matrix CSV
            </Button>
          </div>
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat
          label="Total common components"
          value={loading ? '...' : totalCommonParts}
          hint="Shared in multiple BOMs"
        />
        <Stat
          label="Critical shared parts"
          value={loading ? '...' : criticalCommonCount}
          tone={criticalCommonCount > 0 ? 'danger' : 'neutral'}
          hint="Can halt multiple assembly lines"
        />
        <Stat
          label="Maximum share breadth"
          value={loading ? '...' : `${maxShared} FGs`}
          hint={`Single part consumed by ${maxShared} FGs`}
        />
      </div>

      {/* Toolbar */}
      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <Input
                type="text"
                placeholder="Search component code, description, or consuming FG..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
              <Button
                variant={categoryFilter === 'ALL' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCategoryFilter('ALL')}
              >
                All types
              </Button>
              <Button
                variant={categoryFilter === 'RM' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCategoryFilter('RM')}
              >
                Raw material (RM)
              </Button>
              <Button
                variant={categoryFilter === 'PM' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => setCategoryFilter('PM')}
              >
                Packaging (PM)
              </Button>
            </div>
          </div>

          <div className="text-xs text-ink-muted">
            Showing <strong className="text-ink tabular-nums">{filteredItems.length}</strong> common parts
          </div>
        </div>
      </Card>

      {/* Grid of Common Components */}
      {loading && data.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-8 text-ink-muted">
            <Spinner size="lg" className="text-brand mb-3" />
            <p className="text-sm font-medium">Scanning Bills of Materials for shared components...</p>
          </div>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card>
          <EmptyState
            title="No common components found"
            body="Common components are parts that appear in 2 or more Finished Good Bills of Materials."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((comp) => {
            const isExpanded = expandedCode === comp.component_code;
            return (
              <Card
                key={comp.component_code}
                padding="none"
                stripe={comp.is_critical ? 'danger' : undefined}
              >
                {/* Header Row */}
                <div
                  onClick={() => setExpandedCode(isExpanded ? null : comp.component_code)}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-sunken/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-code text-xs font-semibold px-2.5 py-1.5 rounded-md bg-brand-tint text-brand-ink border border-line shrink-0">
                      {comp.component_code}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-ink text-sm">{comp.component_description}</h3>
                        <Badge tone={comp.category === 'PM' ? 'info' : 'neutral'}>{comp.category}</Badge>
                        {comp.is_critical && <Badge tone="danger" dot>Critical</Badge>}
                      </div>
                      <div className="text-xs text-ink-muted flex items-center gap-3 mt-1">
                        <span>UOM: <strong className="text-ink">{comp.uom}</strong></span>
                        <span>• Safety stock: <strong className="text-ink tabular-nums">{comp.safety_stock}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge tone="info">
                      <Boxes className="w-3.5 h-3.5" />
                      Shared in {comp.shared_in_fgs_count} finished goods
                    </Badge>
                    <span className="text-xs text-brand-ink font-medium">
                      {isExpanded ? 'Hide FGs' : 'Show FGs'}
                    </span>
                  </div>
                </div>

                {/* Expanded Consuming FGs Detail */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 bg-sunken/40 border-t border-line">
                    <div className="text-xs font-semibold text-ink mb-2 flex items-center gap-1.5">
                      <Boxes className="w-3.5 h-3.5 text-brand" />
                      Consuming finished goods ({comp.consuming_fgs.length} models)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {comp.consuming_fgs.map((fg) => (
                        <div
                          key={`${fg.fg_code}-${fg.bom_version}`}
                          className="bg-surface p-3 rounded-md border border-line text-xs flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between font-semibold text-ink">
                              <span className="font-code">{fg.fg_code}</span>
                              <Badge tone="neutral">{fg.bom_version}</Badge>
                            </div>
                            <div className="text-ink-muted mt-1 line-clamp-1">{fg.fg_description}</div>
                          </div>
                          <div className="mt-2 pt-2 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                            <span>Per unit usage:</span>
                            <span className="font-semibold text-brand-ink tabular-nums">
                              {fg.qty} {fg.uom}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CommonComponentsDashboard;
