import { PsqTreeData, PsqComponentSearchData, PsqChildPartSwapItem, StandardWorksheetRow } from '../../../../types';

export const BLANK_PSQ_SWAP_DATA: PsqComponentSearchData = {
  productName: "",
  productNumber: "",
  customerName: "",
  testResultSpecification: "",
  activeStage: 0,
  stage0: {
    bobOriginal: "",
    wowOriginal: "",
    bobRepeat1: "",
    wowRepeat1: "",
    bobRepeat2: "",
    wowRepeat2: "",
    bobRepeat3: "",
    wowRepeat3: "",
    measurementGood: false,
    deltaMStatus: 'pending',
    deltaPStatus: 'pending',
    notes: ""
  },
  stage1: {
    bobRepeat1: "",
    wowRepeat1: "",
    bobRepeat2: "",
    wowRepeat2: "",
    bobRepeat3: "",
    wowRepeat3: "",
    processGood: false,
    assemblyProcessStatus: 'pending',
    partsStatus: 'pending',
    notes: ""
  },
  stage2: {
    childParts: [],
    contributingPartName: "",
    notes: ""
  }
};

export const DEFAULT_PSQ_SWAP_DATA: PsqComponentSearchData = {
  productName: "High Pressure Fuel Pump Sub-Assembly",
  productNumber: "HPFP-8840-X2",
  customerName: "Mahindra & Mahindra Ltd",
  testResultSpecification: "Output pressure: 180 - 220 bar @ 2000 RPM (Spec min: 180 bar)",
  activeStage: 2,

  stage0: {
    bobOriginal: "215 bar (Good)",
    wowOriginal: "142 bar (Bad)",
    bobRepeat1: "214 bar",
    wowRepeat1: "140 bar",
    bobRepeat2: "215 bar",
    wowRepeat2: "143 bar",
    bobRepeat3: "216 bar",
    wowRepeat3: "141 bar",
    measurementGood: true,
    deltaMStatus: 'eliminated',
    deltaPStatus: 'active',
    notes: "BOB remains BOB (~215 bar) & WOW remains WOW (~142 bar). Gauge repeatability confirmed OK."
  },

  stage1: {
    bobRepeat1: "214 bar",
    wowRepeat1: "142 bar",
    bobRepeat2: "215 bar",
    wowRepeat2: "140 bar",
    bobRepeat3: "215 bar",
    wowRepeat3: "141 bar",
    processGood: true,
    assemblyProcessStatus: 'eliminated',
    partsStatus: 'active',
    notes: "BOB remains BOB & WOW remains WOW after disassembly and re-assembly. Assembly torque & tightening sequence confirmed OK."
  },

  stage2: {
    childParts: [
      { id: '1', partName: "Plunger Assembly", wowInBobValue: "141 bar (WOW)", wowInBobResult: "WOW", bobInWowValue: "216 bar (BOB)", bobInWowResult: "BOB", isDefective: true, status: 'target', notes: "Red X Root Cause: Plunger barrel clearance out of spec." },
      { id: '2', partName: "Inlet Check Valve", wowInBobValue: "214 bar (BOB)", wowInBobResult: "BOB", bobInWowValue: "142 bar (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
      { id: '3', partName: "Discharge Valve", wowInBobValue: "215 bar (BOB)", wowInBobResult: "BOB", bobInWowValue: "140 bar (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
      { id: '4', partName: "Return Spring", wowInBobValue: "214 bar (BOB)", wowInBobResult: "BOB", bobInWowValue: "143 bar (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
      { id: '5', partName: "Drive Shaft", wowInBobValue: "215 bar (BOB)", wowInBobResult: "BOB", bobInWowValue: "141 bar (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' }
    ],
    contributingPartName: "Plunger Assembly",
    notes: "Swapping Plunger Assembly from WOW to BOB reproduced the 141 bar pressure drop defect."
  }
};

export const BLANK_PSQ_TREE_DATA: PsqTreeData = {
  projectStatement: "",
  bigXTarget: "",
  ftqRejectionRate: "",
  estimatedCost: "",
  treeType: 'swap_analysis',
  rootNodes: [],
  swapData: BLANK_PSQ_SWAP_DATA
};

export const DEFAULT_PSQ_TREE_DATA: PsqTreeData = {
  projectStatement: "High Pressure Fuel Pump Output Pressure Drop at 2000 RPM",
  bigXTarget: "Plunger Assembly (Component Search Red X)",
  ftqRejectionRate: "14.2%",
  estimatedCost: "â‚¹ 4,80,000 / month",
  treeType: 'swap_analysis',
  rootNodes: [],
  swapData: DEFAULT_PSQ_SWAP_DATA
};

export function generateEliminationTreeFromWorksheet(
  worksheet: StandardWorksheetRow[],
  contextInfo?: { title?: string; problemStatement?: string; productComponent?: string; bigXTarget?: string }
): PsqTreeData {
  if (!worksheet || worksheet.length === 0) {
    return {
      projectStatement: contextInfo?.problemStatement || contextInfo?.title || "Standard Worksheet Elimination Tree",
      bigXTarget: "",
      ftqRejectionRate: "",
      estimatedCost: "",
      treeType: 'swap_analysis',
      rootNodes: [],
      swapData: BLANK_PSQ_SWAP_DATA
    };
  }

  const gageRows = worksheet.filter(r => r.category === 'measurement' || r.operationName.toLowerCase().includes('gage') || r.operationName.toLowerCase().includes('measur'));
  let measurementGood = true;
  let deltaMStatus: 'eliminated' | 'target' | 'pending' = 'eliminated';
  let deltaPStatus: 'active' | 'eliminated' | 'pending' = 'active';
  const stage0Bob = worksheet[0]?.bobObserved || "";
  const stage0Wow = worksheet[0]?.wowObserved || "";
  let stage0Notes = "Gage repeatability verified from standard worksheet.";

  if (gageRows.length > 0) {
    const hasTarget = gageRows.some(r => r.status === 'target');
    if (hasTarget) {
      measurementGood = false;
      deltaMStatus = 'target';
      deltaPStatus = 'eliminated';
      stage0Notes = 'Measurement gage error isolated as root cause.';
    }
  }

  const processRows = worksheet.filter(r => r.category === 'assembly' || r.operationName.toLowerCase().includes('process') || r.operationName.toLowerCase().includes('assembly'));
  let processGood = true;
  let assemblyProcessStatus: 'eliminated' | 'target' | 'pending' = 'eliminated';
  let partsStatus: 'active' | 'eliminated' | 'pending' = 'active';
  let stage1Notes = "Assembly torque and fixture confirmed OK.";

  if (processRows.length > 0) {
    const hasTarget = processRows.some(r => r.status === 'target');
    if (hasTarget) {
      processGood = false;
      assemblyProcessStatus = 'target';
      partsStatus = 'eliminated';
      stage1Notes = 'Assembly torque / process sequence isolated as root cause.';
    }
  }

  const componentRows = worksheet.filter(r => r.category === 'component' || r.category === 'parameter');
  const childParts: PsqChildPartSwapItem[] = componentRows.map((r, idx) => {
    const isTarget = r.status === 'target';
    const isElim = r.status === 'eliminated';

    return {
      id: r.id || `child-${idx + 1}`,
      partName: r.operationName || `Component ${idx + 1}`,
      wowInBobValue: isTarget ? `${r.wowObserved || 'Defect'} (WOW)` : `${r.bobObserved || 'Nominal'} (BOB)`,
      wowInBobResult: isTarget ? 'WOW' : (isElim ? 'BOB' : ''),
      bobInWowValue: isTarget ? `${r.bobObserved || 'Nominal'} (BOB)` : `${r.wowObserved || 'Defect'} (WOW)`,
      bobInWowResult: isTarget ? 'BOB' : (isElim ? 'WOW' : ''),
      isDefective: isTarget,
      status: isTarget ? 'target' : (isElim ? 'eliminated' : 'pending'),
      notes: r.notes || (isTarget ? `RED X ISOLATED: Swapping ${r.operationName} transfers defect pattern!` : 'Swap test showed no variance contribution.')
    };
  });

  const targetPart = childParts.find(p => p.isDefective || p.status === 'target');
  const targetWorksheetRow = worksheet.find(r => r.status === 'target');
  const bigXName = targetPart ? targetPart.partName : (targetWorksheetRow ? targetWorksheetRow.operationName : '');

  const swapData: PsqComponentSearchData = {
    productName: contextInfo?.productComponent || "Assembly System",
    productNumber: "",
    customerName: "",
    testResultSpecification: worksheet[0]?.standardSpec || "",
    activeStage: targetPart ? 2 : (assemblyProcessStatus === 'eliminated' ? 2 : (deltaMStatus === 'eliminated' ? 1 : 0)),
    stage0: {
      bobOriginal: stage0Bob || (childParts[0]?.bobInWowValue || ""),
      wowOriginal: stage0Wow || (childParts[0]?.wowInBobValue || ""),
      bobRepeat1: stage0Bob,
      wowRepeat1: stage0Wow,
      bobRepeat2: stage0Bob,
      wowRepeat2: stage0Wow,
      bobRepeat3: stage0Bob,
      wowRepeat3: stage0Wow,
      measurementGood,
      deltaMStatus,
      deltaPStatus,
      notes: stage0Notes
    },
    stage1: {
      bobRepeat1: stage0Bob,
      wowRepeat1: stage0Wow,
      bobRepeat2: stage0Bob,
      wowRepeat2: stage0Wow,
      bobRepeat3: stage0Bob,
      wowRepeat3: stage0Wow,
      processGood,
      assemblyProcessStatus,
      partsStatus,
      notes: stage1Notes
    },
    stage2: {
      childParts,
      contributingPartName: bigXName,
      notes: targetPart ? `Big X Target: ${bigXName} isolated as contributing root cause.` : ""
    }
  };

  return {
    projectStatement: contextInfo?.problemStatement || contextInfo?.title || "Component search method & elimination tree generated from Standard Worksheet.",
    bigXTarget: bigXName ? `${bigXName} (Red X Root Cause)` : "",
    ftqRejectionRate: "",
    estimatedCost: "",
    treeType: 'swap_analysis',
    rootNodes: [],
    swapData
  };
}

export const PRESET_EXAMPLES: { name: string; desc: string; data: PsqComponentSearchData }[] = [
  {
    name: "Fuel Pump (Pressure Drop)",
    desc: "Stage 0 (OK) â†’ Stage 1 (OK) â†’ Stage 2 (Plunger Barrel Clearance)",
    data: DEFAULT_PSQ_SWAP_DATA
  },
  {
    name: "Starter Motor (High Cranking Current)",
    desc: "Stage 0 (OK) â†’ Stage 1 (OK) â†’ Stage 2 (Armature Commutator Runout)",
    data: {
      productName: "Starter Motor 12V 2.2kW",
      productNumber: "STR-9921-HD",
      customerName: "Tata Motors Commercial",
      testResultSpecification: "No-load Cranking Current < 160 A (Spec max 170A)",
      activeStage: 2,
      stage0: {
        bobOriginal: "155 A (Good)",
        wowOriginal: "245 A (Bad)",
        bobRepeat1: "154 A",
        wowRepeat1: "242 A",
        bobRepeat2: "155 A",
        wowRepeat2: "246 A",
        bobRepeat3: "156 A",
        wowRepeat3: "244 A",
        measurementGood: true,
        deltaMStatus: 'eliminated',
        deltaPStatus: 'active',
        notes: "Current clamp repeatability verified within Â±2A."
      },
      stage1: {
        bobRepeat1: "155 A",
        wowRepeat1: "245 A",
        bobRepeat2: "156 A",
        wowRepeat2: "244 A",
        bobRepeat3: "154 A",
        wowRepeat3: "245 A",
        processGood: true,
        assemblyProcessStatus: 'eliminated',
        partsStatus: 'active',
        notes: "Motor housing bolt torque sequence confirmed OK."
      },
      stage2: {
        childParts: [
          { id: '1', partName: "Armature Assembly", wowInBobValue: "242 A (WOW)", wowInBobResult: "WOW", bobInWowValue: "155 A (BOB)", bobInWowResult: "BOB", isDefective: true, status: 'target', notes: "Armature commutator runout caused high brush resistance." },
          { id: '2', partName: "Carbon Brush Set", wowInBobValue: "155 A (BOB)", wowInBobResult: "BOB", bobInWowValue: "245 A (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
          { id: '3', partName: "Drive Pinion Clutch", wowInBobValue: "156 A (BOB)", wowInBobResult: "BOB", bobInWowValue: "244 A (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
          { id: '4', partName: "Planetary Gear Set", wowInBobValue: "154 A (BOB)", wowInBobResult: "BOB", bobInWowValue: "245 A (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' }
        ],
        contributingPartName: "Armature Assembly",
        notes: "Swapping Armature reproduced high cranking current defect."
      }
    }
  },
  {
    name: "Brake Booster (Vacuum Leakage)",
    desc: "Stage 0 (OK) â†’ Stage 1 (OK) â†’ Stage 2 (Diaphragm Valve Seal)",
    data: {
      productName: "Tandem Vacuum Brake Booster",
      productNumber: "VBB-300-ABS",
      customerName: "Maruti Suzuki India",
      testResultSpecification: "Vacuum loss < 0.05 bar/min at -0.8 bar hold",
      activeStage: 2,
      stage0: {
        bobOriginal: "0.01 bar/min (Good)",
        wowOriginal: "0.42 bar/min (Bad)",
        bobRepeat1: "0.01 bar/min",
        wowRepeat1: "0.41 bar/min",
        bobRepeat2: "0.02 bar/min",
        wowRepeat2: "0.43 bar/min",
        bobRepeat3: "0.01 bar/min",
        wowRepeat3: "0.42 bar/min",
        measurementGood: true,
        deltaMStatus: 'eliminated',
        deltaPStatus: 'active',
        notes: "Digital differential pressure manometer gauge repeatability confirmed."
      },
      stage1: {
        bobRepeat1: "0.01 bar/min",
        wowRepeat1: "0.42 bar/min",
        bobRepeat2: "0.02 bar/min",
        wowRepeat2: "0.41 bar/min",
        bobRepeat3: "0.01 bar/min",
        wowRepeat3: "0.43 bar/min",
        processGood: true,
        assemblyProcessStatus: 'eliminated',
        partsStatus: 'active',
        notes: "Shell crimping and guide pin alignment verified OK."
      },
      stage2: {
        childParts: [
          { id: '1', partName: "Diaphragm Valve Seal", wowInBobValue: "0.41 bar/min (WOW)", wowInBobResult: "WOW", bobInWowValue: "0.02 bar/min (BOB)", bobInWowResult: "BOB", isDefective: true, status: 'target', notes: "Diaphragm lip flash caused air seepage under negative pressure." },
          { id: '2', partName: "Reaction Disc", wowInBobValue: "0.01 bar/min (BOB)", wowInBobResult: "BOB", bobInWowValue: "0.42 bar/min (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
          { id: '3', partName: "Air Filter Element", wowInBobValue: "0.02 bar/min (BOB)", wowInBobResult: "BOB", bobInWowValue: "0.41 bar/min (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' },
          { id: '4', partName: "Return Spring", wowInBobValue: "0.01 bar/min (BOB)", wowInBobResult: "BOB", bobInWowValue: "0.43 bar/min (WOW)", bobInWowResult: "WOW", isDefective: false, status: 'eliminated' }
        ],
        contributingPartName: "Diaphragm Valve Seal",
        notes: "Swapping Diaphragm Seal reproduced the vacuum leak defect."
      }
    }
  }
];

export function normalizePsqSwapData(raw: any): PsqComponentSearchData {
  if (!raw) return BLANK_PSQ_SWAP_DATA;
  const s = raw.swapData || raw.swap_data || raw;
  const s0 = s.stage0 || s.stage_0 || {};
  const s1 = s.stage1 || s.stage_1 || {};
  const s2 = s.stage2 || s.stage_2 || {};

  const rawChildParts = s2.childParts || s2.child_parts || [];
  const childParts: PsqChildPartSwapItem[] = Array.isArray(rawChildParts) ? rawChildParts.map((cp: any, idx: number) => ({
    id: cp.id || `cp-${idx}`,
    partName: cp.partName || cp.part_name || '',
    wowInBobValue: cp.wowInBobValue || cp.wow_in_bob_value || '',
    wowInBobResult: cp.wowInBobResult || cp.wow_in_bob_result || '',
    bobInWowValue: cp.bobInWowValue || cp.bob_in_wow_value || '',
    bobInWowResult: cp.bobInWowResult || cp.bob_in_wow_result || '',
    isDefective: Boolean(cp.isDefective ?? cp.is_defective),
    status: cp.status || (cp.isDefective ? 'target' : 'eliminated'),
    notes: cp.notes || ''
  })) : [];

  return {
    productName: s.productName || s.product_name || '',
    productNumber: s.productNumber || s.product_number || '',
    customerName: s.customerName || s.customer_name || '',
    testResultSpecification: s.testResultSpecification || s.test_result_specification || '',
    activeStage: (Number(s.activeStage ?? s.active_stage ?? 0) || 0) as 0 | 1 | 2,
    stage0: {
      bobOriginal: s0.bobOriginal || s0.bob_original || '',
      wowOriginal: s0.wowOriginal || s0.wow_original || '',
      bobRepeat1: s0.bobRepeat1 || s0.bob_repeat_1 || '',
      wowRepeat1: s0.wowRepeat1 || s0.wow_repeat_1 || '',
      bobRepeat2: s0.bobRepeat2 || s0.bob_repeat_2 || '',
      wowRepeat2: s0.wowRepeat2 || s0.wow_repeat_2 || '',
      bobRepeat3: s0.bobRepeat3 || s0.bob_repeat_3 || '',
      wowRepeat3: s0.wowRepeat3 || s0.wow_repeat_3 || '',
      measurementGood: Boolean(s0.measurementGood ?? s0.measurement_good),
      deltaMStatus: s0.deltaMStatus || s0.delta_m_status || 'pending',
      deltaPStatus: s0.deltaPStatus || s0.delta_p_status || 'pending',
      notes: s0.notes || ''
    },
    stage1: {
      bobRepeat1: s1.bobRepeat1 || s1.bob_repeat_1 || '',
      wowRepeat1: s1.wowRepeat1 || s1.wow_repeat_1 || '',
      bobRepeat2: s1.bobRepeat2 || s1.bob_repeat_2 || '',
      wowRepeat2: s1.wowRepeat2 || s1.wow_repeat_2 || '',
      bobRepeat3: s1.bobRepeat3 || s1.bob_repeat_3 || '',
      wowRepeat3: s1.wowRepeat3 || s1.wow_repeat_3 || '',
      processGood: Boolean(s1.processGood ?? s1.process_good),
      assemblyProcessStatus: s1.assemblyProcessStatus || s1.assembly_process_status || 'pending',
      partsStatus: s1.partsStatus || s1.parts_status || 'pending',
      notes: s1.notes || ''
    },
    stage2: {
      childParts,
      contributingPartName: s2.contributingPartName || s2.contributing_part_name || '',
      notes: s2.notes || ''
    }
  };
}
