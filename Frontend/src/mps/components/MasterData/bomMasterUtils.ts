import { BOMItem } from '../../types';
import { BOMLineDTO } from '../../services/bomService';

export function bomDtoToFrontend(dto: BOMLineDTO): BOMItem {
  return {
    id: String(dto.id),
    fgCode: dto.fg_code,
    fgDescription: dto.fg_description,
    componentCode: dto.component_code,
    componentDescription: dto.component_description,
    qty: dto.qty,
    uom: dto.uom,
    category: dto.category as 'RM' | 'PM'
  };
}

export function exportBomCsv(displayData: BOMItem[]) {
  const headers = [
    'FG Code',
    'FG Description',
    'Component Code',
    'Component Description',
    'Quantity Per Unit',
    'UOM',
    'Category',
    'BOM Version',
    'Component Role'
  ];
  const rows = displayData.map((b) => [
    `"${b.fgCode}"`,
    `"${b.fgDescription}"`,
    `"${b.componentCode}"`,
    `"${b.componentDescription}"`,
    b.qty,
    `"${b.uom}"`,
    `"${b.category}"`
  ]);
  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `BOM_Master_Export_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
}

export function downloadBomTemplateCsv() {
  const headers = ['FG Code', 'FG Description', 'Component Code', 'Component Description', 'Quantity Per Unit', 'UOM', 'Category'];
  const sampleRows = [
    '7.06496.03.0,"15W-40 DIESEL OIL 5L CAN",1.02345.01.0,"5L HDPE CAN BLOW MOLDED",1.000,PC,PM',
    '7.06496.03.0,"15W-40 DIESEL OIL 5L CAN",1.02345.02.0,"38MM INDUCTION SEAL CAP",1.000,PC,PM',
    '7.06496.03.0,"15W-40 DIESEL OIL 5L CAN",2.01234.05.0,"VIRGIN BASE OIL GROUP II",4.250,L,RM',
    '7.06496.03.0,"15W-40 DIESEL OIL 5L CAN",3.05678.01.0,"MULTI-GRADE HEAVY DUTY ADDITIVE",0.750,KG,RM'
  ];
  const csvContent = [headers.join(','), ...sampleRows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'BOM_Master_Upload_Template.csv';
  link.click();
}
