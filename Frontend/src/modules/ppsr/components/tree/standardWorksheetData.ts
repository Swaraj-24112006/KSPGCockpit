import { StandardWorksheetRow } from '../../../../types';

export const SAMPLE_STANDARD_WORKSHEET: StandardWorksheetRow[] = [
  {
    id: 'sw-1',
    stepNo: 'OP 10',
    operationName: 'Gauge Repeatability & Pressure Transducer Calibration',
    category: 'measurement',
    standardSpec: 'Transducer error < Â±0.5 bar (Linear)',
    bobObserved: '215 bar (Good)',
    wowObserved: '142 bar (Bad - repeat reading identical)',
    status: 'eliminated',
    notes: 'Delta M ruled out: Gauge measurement system is repeatable.'
  },
  {
    id: 'sw-2',
    stepNo: 'OP 20',
    operationName: 'Assembly Torquing & Housing Seating Sequence',
    category: 'assembly',
    standardSpec: 'Torque 25.0 Â± 2.0 Nm; 0-gap face contact',
    bobObserved: '24.8 Nm (Nominal)',
    wowObserved: '25.1 Nm (Reassembled WOW stays WOW)',
    status: 'eliminated',
    notes: 'Assembly process ruled out: Disassembly & re-torquing confirmed OK.'
  },
  {
    id: 'sw-3',
    stepNo: 'OP 30',
    operationName: 'Plunger Spring Force & Free Height',
    category: 'component',
    standardSpec: 'Free height 42.5 Â± 0.5 mm, Force 120N',
    bobObserved: '42.4 mm (121 N)',
    wowObserved: '42.6 mm (119 N)',
    status: 'eliminated',
    notes: 'Swapping Plunger Spring between BOB and WOW showed no variance.'
  },
  {
    id: 'sw-4',
    stepNo: 'OP 40',
    operationName: 'Delivery Check Valve & Internal Seat Sealing',
    category: 'component',
    standardSpec: 'Internal seat Ra < 0.4 Âµm, 0 burrs',
    bobObserved: '0.22 Âµm (Smooth seat, seals 216 bar)',
    wowObserved: 'Micro-burr on seat edge; drops to 141 bar',
    status: 'target',
    notes: 'ðŸŽ¯ RED X ROOT CAUSE: Swapping Check Valve transfers WOW defect to BOB unit!'
  },
  {
    id: 'sw-5',
    stepNo: 'OP 50',
    operationName: 'Inlet Metering Solenoid Coil',
    category: 'component',
    standardSpec: 'Resistance 3.2 Â± 0.2 Î©',
    bobObserved: '3.21 Î©',
    wowObserved: '3.19 Î©',
    status: 'eliminated',
    notes: 'Electrical resistance & coil response within spec.'
  },
  {
    id: 'sw-6',
    stepNo: 'OP 60',
    operationName: 'Main Housing Body & Galling',
    category: 'component',
    standardSpec: 'Bore concentricity < 0.015 mm',
    bobObserved: '0.008 mm',
    wowObserved: '0.010 mm',
    status: 'eliminated',
    notes: 'Housing bore geometry confirmed OK.'
  }
];
