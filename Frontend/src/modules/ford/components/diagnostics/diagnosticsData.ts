export interface TestBarcodeItem {
  id: string;
  title: string;
  type: 'FG_SERIAL' | 'MOTHER_BOX' | 'FORD_AIAG' | 'GS1';
  symbology: string;
  rawPayload: string;
  cleanCode: string;
  description: string;
  qrDataUrl?: string;
}

export const INITIAL_TEST_BARCODES: TestBarcodeItem[] = [
  {
    id: 'test-1',
    title: 'Brake Caliper FG Unit (Data Matrix / Direct Part Mark)',
    type: 'FG_SERIAL',
    symbology: 'DATA_MATRIX (ECC200)',
    rawPayload: 'FG-BRK-20260901-001',
    cleanCode: 'FG-BRK-20260901-001',
    description: 'Single component 2D code for Station 1 Packaging buffer'
  },
  {
    id: 'test-2',
    title: 'Datalogic AIM-Prefixed FG Unit',
    type: 'FG_SERIAL',
    symbology: 'DATA_MATRIX with AIM ID',
    rawPayload: ']d1FG-BRK-20260901-002',
    cleanCode: 'FG-BRK-20260901-002',
    description: 'Scanner emits ]d1 ISO identifier before serial'
  },
  {
    id: 'test-3',
    title: 'Mother Box Aggregate QR Code',
    type: 'MOTHER_BOX',
    symbology: 'QR_CODE (Model 2)',
    rawPayload: 'BOX-20260901-BRK-001',
    cleanCode: 'BOX-20260901-BRK-001',
    description: 'Box-level aggregation label for Station 2 Dispatch & Station 3 Sister Concern'
  },
  {
    id: 'test-4',
    title: 'Ford AIAG B-10 Automotive Data Matrix',
    type: 'FORD_AIAG',
    symbology: 'DATA_MATRIX (ISO 15434)',
    rawPayload: '[)>*06*PBRK-2026-X1*SFG-BRK-20260901-003*Q1*',
    cleanCode: 'FG-BRK-20260901-003',
    description: 'Ford standard composite trailer containing Part No (P) and Serial (S)'
  },
  {
    id: 'test-5',
    title: 'GS1 Application Identifier DataMatrix',
    type: 'GS1',
    symbology: 'GS1_DATAMATRIX',
    rawPayload: '(21)FG-ENG-20260901-004',
    cleanCode: 'FG-ENG-20260901-004',
    description: 'Global standard serial with AI (21)'
  }
];
