import { Eye } from 'lucide-react';
import { cx } from '../../lib/cx';
import { formatIndianRupees } from '../../lib/format';
import type { Kaizen } from '../../types';
import { Button, Card, EmptyState, Field, Input, Select, Spinner, Table, TableEmpty, Td, Th, Tr } from '../../ui';
import type { CategoryConfig, CategoryKey, CftMember } from './types';

interface CftScoringTableProps {
  kaizens: Kaizen[];
  categories: CategoryConfig[];
  cftMembers: CftMember[];
  presentMemberIds: string[];
  ratings: Record<string, Record<string, number>>;
  categoryOverrides: Record<string, CategoryKey>;
  selectedMonth: string;
  selectedYear: string;
  searchQuery: string;
  categoryFilter: string;
  benefitFilter: string;
  isLoading: boolean;
  onSearchChange: (val: string) => void;
  onCategoryFilterChange: (val: string) => void;
  onBenefitFilterChange: (val: string) => void;
  onClearFilters: () => void;
  onCategoryOverrideChange: (kaizenId: string, cat: CategoryKey) => void;
  onRateKaizen: (memberId: string, kaizenId: string, stars: number) => void;
  onInspectKaizen: (k: Kaizen) => void;
  resolveCategory: (k: Kaizen) => CategoryKey;
  getCumulativeScore: (kaizenId: string) => { totalScore: number; votesCount: number };
}

export default function CftScoringTable({
  kaizens,
  categories,
  cftMembers,
  presentMemberIds,
  ratings,
  selectedMonth,
  selectedYear,
  searchQuery,
  categoryFilter,
  benefitFilter,
  isLoading,
  onSearchChange,
  onCategoryFilterChange,
  onBenefitFilterChange,
  onClearFilters,
  onCategoryOverrideChange,
  onRateKaizen,
  onInspectKaizen,
  resolveCategory,
  getCumulativeScore,
}: CftScoringTableProps) {
  const presentMembers = cftMembers.filter((m) => presentMemberIds.includes(m.id));
  const hasFilters = Boolean(searchQuery.trim()) || categoryFilter !== 'All' || benefitFilter !== 'All';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Kaizen evaluation matrix ({kaizens.length})
          </h2>
          <p className="text-xs text-ink-muted">
            Score each submitted Kaizen from 1 (minimal) to 5 (outstanding) per present reviewer.
          </p>
        </div>
        {isLoading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Spinner size="sm" />
            <span>Syncing scores...</span>
          </span>
        )}
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <Field label="Search" className="md:col-span-5">
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Serial number, title, initiator, or location"
            />
          </Field>
          <Field label="Department category" className="md:col-span-4">
            <Select value={categoryFilter} onChange={(e) => onCategoryFilterChange(e.target.value)}>
              <option value="All">All minifactories and departments</option>
              {categories.map((c) => (
                <option key={c.key} value={c.key}>{c.title}</option>
              ))}
            </Select>
          </Field>
          <Field label="PQCDSM benefit" className="md:col-span-3">
            <Select value={benefitFilter} onChange={(e) => onBenefitFilterChange(e.target.value)}>
              <option value="All">All benefits</option>
              <option value="p">P - Productivity</option>
              <option value="q">Q - Quality</option>
              <option value="c">C - Cost</option>
              <option value="d">D - Delivery</option>
              <option value="s">S - Safety</option>
              <option value="m">M - Morale</option>
            </Select>
          </Field>
        </div>
      </Card>

      <Table>
        <thead>
          <tr>
            <Th>ID and date</Th>
            <Th>Kaizen and initiator</Th>
            <Th>Category</Th>
            <Th>Before and after</Th>
            <Th numeric>Savings</Th>
            <Th>Present CFT ratings (1 to 5)</Th>
            <Th numeric>Total score</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {kaizens.length === 0 ? (
            <TableEmpty colSpan={8}>
              <EmptyState
                title={`No Kaizens match filters for ${selectedMonth} ${selectedYear}`}
                body={
                  hasFilters
                    ? 'Clear your search or category filters to view submitted Kaizens.'
                    : 'Submitted and reviewed Kaizens for the selected period will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button size="sm" onClick={onClearFilters}>Reset filters</Button>
                  ) : undefined
                }
              />
            </TableEmpty>
          ) : (
            kaizens.map((k) => {
              const currentCategory = resolveCategory(k);
              const { totalScore, votesCount } = getCumulativeScore(k.id);

              return (
                <Tr key={k.id}>
                  <Td className="whitespace-nowrap">
                    <div className="font-code text-xs font-medium text-ink">{k.srNo}</div>
                    <div className="text-xs text-ink-muted">
                      {(k as any).implementationDate || k.implementedDate || k.closingTargetDate || '—'}
                    </div>
                  </Td>

                  <Td className="min-w-40">
                    <button
                      type="button"
                      onClick={() => onInspectKaizen(k)}
                      className="text-left font-medium text-brand-ink hover:underline cursor-pointer"
                    >
                      {k.title}
                    </button>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {k.ideaBy} · {(k as any).miniFactory || k.minifactory || '—'} {k.location ? `· ${k.location}` : ''}
                    </div>
                  </Td>

                  <Td className="w-40">
                    <Select
                      aria-label={`Category for ${k.srNo}`}
                      value={currentCategory}
                      onChange={(e) => onCategoryOverrideChange(k.id, e.target.value as CategoryKey)}
                    >
                      {categories.map((c) => (
                        <option key={c.key} value={c.key}>{c.title}</option>
                      ))}
                    </Select>
                  </Td>

                  <Td className="min-w-44 max-w-60">
                    <div className="text-xs text-ink-muted line-clamp-2">
                      <span className="font-medium text-danger-ink">Before: </span>
                      {k.problemBefore || '—'}
                    </div>
                    <div className="text-xs text-ink line-clamp-2 mt-0.5">
                      <span className="font-medium text-ok-ink">After: </span>
                      {k.counterMeasureAfter || '—'}
                    </div>
                  </Td>

                  <Td numeric className="whitespace-nowrap font-medium">
                    {k.costSave ? formatIndianRupees(k.costSave) : '—'}
                  </Td>

                  <Td className="min-w-52">
                    <div className="flex flex-wrap gap-1.5 py-1">
                      {presentMembers.map((m) => {
                        const currentRating = ratings[m.id]?.[k.id] || 0;
                        return (
                          <div key={m.id} className="rounded-md border border-line bg-surface p-1 space-y-1">
                            <span className="block text-xs font-medium text-ink-muted truncate max-w-16">
                              {m.name.split(' ')[0]}
                            </span>
                            <div className="flex items-center gap-0.5" role="group" aria-label={`Rating by ${m.name} for ${k.srNo}`}>
                              {[1, 2, 3, 4, 5].map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  aria-pressed={currentRating === val}
                                  onClick={() => onRateKaizen(m.id, k.id, val)}
                                  className={cx(
                                    'w-5 h-5 text-xs font-medium rounded-sm transition-colors cursor-pointer tabular-nums',
                                    currentRating === val
                                      ? 'bg-brand text-white font-semibold'
                                      : 'bg-sunken text-ink hover:bg-brand-tint hover:text-brand-ink'
                                  )}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Td>

                  <Td numeric className="whitespace-nowrap">
                    <div className="text-sm font-semibold text-ink">{totalScore} pts</div>
                    <div className="text-xs text-ink-muted">{votesCount} / {presentMemberIds.length} votes</div>
                  </Td>

                  <Td className="whitespace-nowrap">
                    <Button variant="ghost" size="sm" icon={Eye} onClick={() => onInspectKaizen(k)}>
                      Inspect
                    </Button>
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </Table>
    </div>
  );
}
