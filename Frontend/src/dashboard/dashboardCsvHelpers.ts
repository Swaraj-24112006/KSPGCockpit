import { Pre2026HistoricalRow } from './dashboardHelpers';

export function downloadPre2026Csv(pre2026Data: Pre2026HistoricalRow[]) {
  const headers = [
    'Year', 'Total_Kaizens_Implemented', 'Active_Employees', 'Kaizens_Per_Employee',
    'Cost_Saved_INR', 'MF1_Count', 'MF2_Count', 'MF3_Count',
    'Machining_Count', 'Maintenance_Count', 'Quality_Count', 'Top_Contributor',
  ];
  const rows = pre2026Data.map((r) => [
    r.year, r.totalImplemented, r.activeEmployees, r.perEmployee, r.costSavedINR,
    r.mf1Count, r.mf2Count, r.mf3Count, r.machiningCount, r.maintenanceCount, r.qualityCount,
    `"${r.topContributor}"`,
  ]);
  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'SFC_Kaizen_Pre2026_Historical_Template.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parsePre2026CsvText(text: string): Pre2026HistoricalRow[] | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const parsedRows: Pre2026HistoricalRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
    if (!cols[0]) continue;
    const totalImpl = Number(cols[1]) || 0;
    const activeEmp = Number(cols[2]) || 190;
    const perEmp = Number(cols[3]) || Number((totalImpl / Math.max(1, activeEmp)).toFixed(2));
    parsedRows.push({
      year: cols[0],
      totalImplemented: totalImpl,
      activeEmployees: activeEmp,
      perEmployee: perEmp,
      costSavedINR: Number(cols[4]) || 0,
      mf1Count: Number(cols[5]) || 0,
      mf2Count: Number(cols[6]) || 0,
      mf3Count: Number(cols[7]) || 0,
      machiningCount: Number(cols[8]) || 0,
      maintenanceCount: Number(cols[9]) || 0,
      qualityCount: Number(cols[10]) || 0,
      topContributor: cols[11] || 'Shopfloor Leader',
    });
  }
  return parsedRows;
}
