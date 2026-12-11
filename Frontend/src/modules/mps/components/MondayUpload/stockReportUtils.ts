import { StockReportItem } from '../../types';
import { todayISO } from '../../utils/dateContext';

export function deriveStockMaterialType(part: string, category?: string): 'FG' | 'RM' | 'PM' {
  if (part.startsWith('7')) return 'FG';
  if (category === 'PM' || part.startsWith('8')) return 'PM';
  return 'RM';
}

export function downloadStockTemplate() {
  const csvContent =
    'Part Number,Material Description,Unrestricted Stock,In Quality Insp,Blocked,Safety Stock,UOM,Storage Location,Plant\n' +
    '7.06496.03.0,Vacuum Pump Panther 2.0L,1200,0,0,500,PC,FG01,1001\n' +
    '7.09629.01.0,FAM B Tandem Pump,950,0,0,400,PC,FG01,1001\n' +
    '100201,Die-Cast Aluminum Housing,2200,100,0,1000,PC,SL01,1001\n' +
    '100202,Precision Rotor Assembly,3100,50,0,1500,PC,SL01,1001\n' +
    '800101,Corrugated Shipping Box 5-Ply,15000,0,0,5000,PC,PM01,1001\n';

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `SAP_MB52_Stock_Template_${todayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function parseStockCsvFallback(rawText: string, uploadStockDate: string): StockReportItem[] {
  const lines = rawText.split('\n');
  const parsed: StockReportItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (
      i === 0 &&
      (line.toLowerCase().includes('part') ||
        line.toLowerCase().includes('stock') ||
        line.toLowerCase().includes('material'))
    ) {
      continue;
    }

    const delimiter = line.includes('\t') ? '\t' : ',';
    const parts = line.split(delimiter).map((s) => s.replace(/^"|"$/g, '').trim());

    if (parts.length >= 2) {
      const partNo = parts[0];
      const desc = parts.length >= 3 ? parts[1] : `Material ${partNo}`;
      const stockStr = parts.length >= 3 ? parts[2] : parts[1];
      const stock = parseFloat(stockStr.replace(/,/g, '')) || 0;
      const safetyStr = parts.length >= 6 ? parts[5] : '500';
      const safety = parseFloat(safetyStr.replace(/,/g, '')) || 500;
      const uom = parts.length >= 7 ? parts[6] : 'PC';
      const sloc = parts.length >= 8 ? parts[7] : 'SL01';

      if (partNo) {
        parsed.push({
          id: `stk-${Date.now()}-${i}`,
          partNumber: partNo,
          materialDescription: desc,
          materialType: deriveStockMaterialType(partNo),
          unrestrictedStock: stock,
          inQualityInsp: 0,
          blocked: 0,
          safetyStock: safety,
          storageLocation: sloc,
          uom,
          plant: '1001',
          stockDate: uploadStockDate,
          lastUpdated: uploadStockDate
        });
      }
    }
  }

  return parsed;
}

export function exportStockCsv(filteredStocks: StockReportItem[], openingStockDate: string) {
  const headers = [
    'Part Number',
    'Material Description',
    'Type',
    'Unrestricted Stock',
    'In Quality Insp',
    'Blocked Stock',
    'Safety Stock',
    'UOM',
    'Storage Location',
    'Plant',
    'Opening Stock Date'
  ];

  const rows = filteredStocks.map((s) => [
    `"${s.partNumber}"`,
    `"${s.materialDescription}"`,
    `"${s.materialType}"`,
    s.unrestrictedStock,
    s.inQualityInsp,
    s.blocked,
    s.safetyStock,
    `"${s.uom}"`,
    `"${s.storageLocation}"`,
    `"${s.plant}"`,
    `"${s.stockDate || s.lastUpdated || openingStockDate}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Stock_Report_MB52_${openingStockDate || todayISO()}.csv`;
  link.click();
}
