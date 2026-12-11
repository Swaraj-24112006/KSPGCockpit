import { MB51Classification, MB51TransactionItem, WeekDefinition } from '../../types';
import { getWeekForTransaction } from '../../utils/weeklyMrpEngine';
import { todayISO, currentMonthISO } from '../../utils/dateContext';

export function deriveMb51Classification(mvt: string, part: string): MB51Classification {
  if (mvt === '101') {
    return part.startsWith('7') ? 'FG_PRODUCTION_RECEIPT' : 'RMPM_RECEIPT';
  }
  if (mvt === '601') {
    return 'FG_DISPATCH';
  }
  return 'OTHER';
}

export function downloadMb51Template(selectedMonth?: string) {
  const csvContent =
    'Material Document,Posting Date,Movement Type,Part Number,Material Description,Quantity,UOM,Storage Location,Partner / Vendor / Line,PO / Order No\n' +
    `5000210031,${todayISO()},101,7.06496.03.0,Vacuum Pump Panther 2.0L,1500,PC,FG01,Line A-PMP2,PRD-88201\n` +
    `5000210032,${todayISO()},101,100201,Die-Cast Aluminum Housing,3000,PC,SL01,Endurance Technologies,PO-4500091211\n` +
    `5000210033,${todayISO()},601,7.06496.03.0,Vacuum Pump Panther 2.0L,2600,PC,FG01,Tata Motors PV & EV,SO-9021102\n` +
    `5000210034,${todayISO()},101,100202,Precision Rotor Assembly,2200,PC,SL01,Bosch India,PO-4500091244\n`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `SAP_MB51_Template_${selectedMonth || currentMonthISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function parseMb51CsvFallback(rawText: string, weeks: WeekDefinition[]): MB51TransactionItem[] {
  const lines = rawText.split('\n');
  const parsed: MB51TransactionItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (
      i === 0 &&
      (line.toLowerCase().includes('mat') ||
        line.toLowerCase().includes('mvt') ||
        line.toLowerCase().includes('doc'))
    ) {
      continue;
    }

    const delimiter = line.includes('\t') ? '\t' : ',';
    const parts = line.split(delimiter).map((s) => s.replace(/^"|"$/g, '').trim());

    if (parts.length >= 4) {
      const matDoc = parts[0];
      const date = parts.length >= 2 ? parts[1] : todayISO();
      const mvt = parts.length >= 3 ? parts[2] : '101';
      const partNo = parts.length >= 4 ? parts[3] : '';
      const desc = parts.length >= 5 ? parts[4] : `Material ${partNo}`;
      const qtyStr = parts.length >= 6 ? parts[5] : '100';
      const qty = parseFloat(qtyStr.replace(/,/g, '')) || 0;
      const uom = parts.length >= 7 ? parts[6] : 'PC';
      const sloc = parts.length >= 8 ? parts[7] : 'SL01';
      const partner = parts.length >= 9 ? parts[8] : '';

      if (partNo && qty > 0) {
        const classification = deriveMb51Classification(mvt, partNo);
        const mappedWeek = getWeekForTransaction(
          { postingDate: date, partNumber: partNo } as any,
          weeks
        );

        parsed.push({
          id: `mb51-${Date.now()}-${i}`,
          materialDocument: matDoc,
          postingDate: date,
          movementType: mvt,
          partNumber: partNo,
          materialDescription: desc,
          quantity: qty,
          uom,
          storageLocation: sloc,
          plant: '1001',
          vendorOrCustomer: partner,
          classification,
          weekId: mappedWeek?.id
        });
      }
    }
  }

  return parsed;
}

export function exportMb51Csv(filteredList: MB51TransactionItem[]) {
  const headers = [
    'Material Document',
    'Posting Date',
    'Movement Type',
    'Classification',
    'Part Number',
    'Description',
    'Quantity',
    'UOM',
    'Storage Location',
    'Partner / Vendor / Line',
    'PO / Order No'
  ];

  const rows = filteredList.map((tx) => [
    `"${tx.materialDocument}"`,
    `"${tx.postingDate}"`,
    `"${tx.movementType}"`,
    `"${tx.classification}"`,
    `"${tx.partNumber}"`,
    `"${tx.materialDescription}"`,
    tx.quantity,
    `"${tx.uom}"`,
    `"${tx.storageLocation}"`,
    `"${tx.vendorOrCustomer || ''}"`,
    `"${tx.poOrOrderNumber || ''}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SAP_MB51_Movement_Report_${todayISO()}.csv`;
  link.click();
}
