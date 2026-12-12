import { AlertCircle, Award, ChevronRight } from 'lucide-react';
import { EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { Badge, Card, Spinner, Table, TableEmpty, Td, Th, Tr } from '../../../ui';

interface EmployeeKaizenRosterTableProps {
  employeesCount: number;
  filteredEmployees: EmployeeLeaderboardItem[];
  unassigned: { total: number; savings: number };
  darkMode: boolean;
  searchTerm: string;
  loadingKaizenId: number | null;
  canSelectKaizen: boolean;
  onSelectEmployeeKaizen: (emp: EmployeeLeaderboardItem) => void;
}

export function EmployeeKaizenRosterTable({
  employeesCount,
  filteredEmployees,
  unassigned,
  loadingKaizenId,
  canSelectKaizen,
  onSelectEmployeeKaizen,
}: EmployeeKaizenRosterTableProps) {
  return (
    <Card className="lg:col-span-7 space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
        <div>
          <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
            <Award className="w-4 h-4 text-brand" strokeWidth={1.75} />
            <span>Employee registry and roster</span>
          </h3>
          <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
            Showing {filteredEmployees.length} of {employeesCount} contributing operators
          </p>
        </div>
      </div>

      <div className="overflow-x-auto max-h-96">
        <Table>
          <thead>
            <tr className="border-b border-line">
              <Th>Contributor</Th>
              <Th>Department</Th>
              <Th className="text-right">Approved</Th>
              <Th className="text-right">Total</Th>
              <Th className="text-right">Savings (₹)</Th>
              <Th className="text-center">Sheet</Th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.length === 0 ? (
              <TableEmpty colSpan={6}>No matching employee records found.</TableEmpty>
            ) : (
              filteredEmployees.map((emp) => {
                const isLoadingThis = loadingKaizenId === emp.latestKaizenId;
                return (
                  <Tr
                    key={emp.name}
                    onClick={() => onSelectEmployeeKaizen(emp)}
                    className="cursor-pointer"
                  >
                    <Td>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs text-ink-muted tabular-nums w-6 shrink-0">
                          #{emp.rank}
                        </span>
                        <span className="font-medium text-ink truncate max-w-[160px]" title={emp.name}>
                          {emp.name}
                        </span>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1 flex-wrap">
                        {emp.departments.length > 0 ? (
                          emp.departments.map((dept) => (
                            <Badge key={dept} tone="neutral">
                              {dept}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-ink-muted">—</span>
                        )}
                      </div>
                    </Td>
                    <Td numeric className="text-ok-ink font-medium">
                      {emp.approved}
                    </Td>
                    <Td numeric>
                      <Badge tone="neutral">{emp.total}</Badge>
                    </Td>
                    <Td numeric className="text-ok-ink font-medium">
                      {emp.savings > 0 ? formatIndianRupeesCompact(emp.savings) : '₹0'}
                    </Td>
                    <Td className="text-center">
                      {emp.latestKaizenId && canSelectKaizen ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEmployeeKaizen(emp);
                          }}
                          className="p-1 rounded-sm text-brand hover:bg-brand-tint cursor-pointer inline-flex items-center justify-center"
                          title="Inspect latest Kaizen sheet"
                          aria-label={`Inspect latest Kaizen for ${emp.name}`}
                        >
                          {isLoadingThis ? <Spinner size="sm" /> : <ChevronRight className="w-4 h-4" />}
                        </button>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </Table>
      </div>

      {unassigned.total > 0 && (
        <div className="pt-3 border-t border-line flex items-center gap-2 text-xs text-ink-muted">
          <AlertCircle className="w-4 h-4 text-warn shrink-0" />
          <span>
            {unassigned.total} Kaizen{unassigned.total > 1 ? 's have' : ' has'} no assigned owner and{' '}
            {unassigned.total > 1 ? 'are' : 'is'} excluded from personal contributor rankings
            {unassigned.savings > 0 ? ` (${formatIndianRupees(unassigned.savings)} in savings)` : ''}.
          </span>
        </div>
      )}
    </Card>
  );
}
