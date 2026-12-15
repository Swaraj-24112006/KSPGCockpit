export interface FlowchartNode {
  id: string;
  type: 'terminal' | 'process' | 'decision' | 'document' | 'database' | 'impact';
  nodeCode: string;
  stepNumber?: string;
  title: string;
  subtitle: string;
  role: string;
  roleTone: 'ok' | 'info' | 'warn' | 'danger' | 'neutral';
  description: string;
  keyInputs: string[];
  keyOutputs: string[];
  yesTarget?: string;
  noTarget?: string;
  yesLabel?: string;
  noLabel?: string;
  isImpactPoint?: boolean;
}

export const FLOWCHART_NODES: FlowchartNode[] = [
  {
    id: 'start',
    nodeCode: 'Start',
    type: 'terminal',
    title: 'START: Idea identification & Gemba walk',
    subtitle: 'Shopfloor workstation inspection',
    role: 'Shopfloor Operator / Technician',
    roleTone: 'ok',
    description: 'Shopfloor employee identifies an operational bottleneck, safety hazard, quality defect, or waste (Muda) at their workstation.',
    keyInputs: ['Observed waste or defect', 'Before photos', 'PQCDSM tagging'],
    keyOutputs: ['Identified Kaizen idea']
  },
  {
    id: 'process-1',
    nodeCode: 'Step1',
    type: 'process',
    stepNumber: 'STEP 1',
    title: '1. Log Kaizen idea & draft sheet',
    subtitle: 'Digitize on shopfloor portal',
    role: 'Operator / Kaizen Initiator',
    roleTone: 'info',
    description: 'Log initial problem statement, 5-Why root cause analysis, and assigned Minifactory tag into the digital system.',
    keyInputs: ['5-Why root cause', 'Minifactory tag', 'Problem statement'],
    keyOutputs: ['Draft Kaizen record (KZ-2026-XXX)']
  },
  {
    id: 'doc-1',
    nodeCode: 'Doc1',
    type: 'document',
    title: 'Document: A4/A3 Kaizen sheet',
    subtitle: 'Digital artifact generated',
    role: 'System Document',
    roleTone: 'warn',
    description: 'Official A4/A3 standardized printable Kaizen sheet generated with Before/After photos and cost impact.',
    keyInputs: ['System form data'],
    keyOutputs: ['Printable Kaizen sheet']
  },
  {
    id: 'process-2',
    nodeCode: 'Step2',
    type: 'process',
    stepNumber: 'STEP 2',
    title: '2. Execute physical countermeasure',
    subtitle: 'Direct shopfloor implementation',
    role: 'Initiator & Maintenance Team',
    roleTone: 'info',
    description: 'Fabricate low-cost jig, install poka-yoke guide, re-arrange 5S layout, or tweak machine parameters.',
    keyInputs: ['Maintenance tooling support', 'In-house materials'],
    keyOutputs: ['Implemented physical Kaizen', 'After implementation photo']
  },
  {
    id: 'decision-1',
    nodeCode: 'Dec1',
    type: 'decision',
    title: 'Is improvement physically verified & safe?',
    subtitle: 'Line leader supervisor checkpoint',
    role: 'Line Supervisor',
    roleTone: 'info',
    description: 'Supervisor physically inspects the workstation to ensure safety compliance, operational validity, and zero quality risk.',
    keyInputs: ['Implemented Kaizen', 'Workstation visit'],
    keyOutputs: ['Supervisor physical sign-off'],
    yesLabel: 'YES: Verified & safe',
    noLabel: 'NO: Refine action',
    yesTarget: 'db-register',
    noTarget: 'process-2'
  },
  {
    id: 'db-register',
    nodeCode: 'DB',
    type: 'database',
    title: 'Database: Kaizen master register DB',
    subtitle: 'Central storage system',
    role: 'Master Database Register',
    roleTone: 'neutral',
    description: 'Kaizen record is indexed in the master database and flagged for monthly Cross-Functional Team (CFT) board review.',
    keyInputs: ['Verified Kaizen record'],
    keyOutputs: ['Indexed in CFT master register board']
  },
  {
    id: 'process-3',
    nodeCode: 'Step3',
    type: 'process',
    stepNumber: 'STEP 3',
    title: '3. CFT committee review & star scoring',
    subtitle: 'Monthly cross-functional evaluation',
    role: 'CFT Committee Board',
    roleTone: 'warn',
    description: 'CFT members (Quality, Production, Maintenance) evaluate the Kaizen on 1-5 star criteria and audit cost savings.',
    keyInputs: ['Master board record', 'Cost audit verification'],
    keyOutputs: ['Cumulative CFT score (1-25 stars)']
  },
  {
    id: 'decision-2',
    nodeCode: 'Dec2',
    type: 'decision',
    title: 'CFT score approved & savings audited?',
    subtitle: 'Committee threshold gate (> 15 stars)',
    role: 'Committee Board Lead',
    roleTone: 'info',
    description: 'Check if total score meets minimum threshold (>15 stars) and savings are verified for official approval.',
    keyInputs: ['CFT committee evaluation'],
    keyOutputs: ['Status classification'],
    yesLabel: 'YES: Approved',
    noLabel: 'NO: Rejected / feedback',
    yesTarget: 'process-impact',
    noTarget: 'end-reject'
  },
  {
    id: 'process-impact',
    nodeCode: 'Impact',
    type: 'impact',
    stepNumber: 'STEP 4',
    isImpactPoint: true,
    title: '4. 5M & process impact assessment',
    subtitle: 'Process safety, PFD & PFMEA audit',
    role: 'CFT Lead & Quality/Safety Specialist',
    roleTone: 'danger',
    description: 'Perform mandatory 5M (Man, Machine, Material, Method, Measurement) change verification, Safety EHS risk check, Process Flow Diagram (PFD) revision, and PFMEA failure mode RPN score update.',
    keyInputs: ['CFT approved Kaizen', '5M / Safety / PFD / PFMEA audit check'],
    keyOutputs: ['Completed 5M process impact assessment sheet', 'PFMEA & safety SOP sign-off']
  },
  {
    id: 'doc-impact',
    nodeCode: 'DocImpact',
    type: 'document',
    title: 'Document: 5M impact sign-off sheet',
    subtitle: 'Mandatory compliance record',
    role: 'Quality & EHS Compliance',
    roleTone: 'warn',
    description: 'Single-sheet formal document containing 5M, Safety, PFD, and PFMEA signed evidence and resource allocations.',
    keyInputs: ['5M assessment data'],
    keyOutputs: ['Signed process impact document']
  },
  {
    id: 'process-4',
    nodeCode: 'Step4',
    type: 'process',
    stepNumber: 'STEP 5',
    title: '5. Horizontal deployment & standardization',
    subtitle: 'Replication across sister plant lines',
    role: 'Quality Engineering & Process Lead',
    roleTone: 'info',
    description: 'Replicate proven Kaizen to sister machines/lines. Update Standard Operating Procedures (SOP), Work Instructions (WI), and PM logs.',
    keyInputs: ['Approved Kaizen standard', 'Sister machine matrix'],
    keyOutputs: ['Standardized operating procedure (SOP)']
  },
  {
    id: 'process-5',
    nodeCode: 'Step5',
    type: 'process',
    stepNumber: 'STEP 6',
    title: '6. Monthly best Kaizen award recognition',
    subtitle: 'Plant Head & management award',
    role: 'Plant Management & Operations Head',
    roleTone: 'warn',
    description: 'Top-scoring Kaizens in each Minifactory earn Monthly Best Awards, Certificate of Excellence, and monetary incentives.',
    keyInputs: ['Final winner ranking'],
    keyOutputs: ['Printed excellence certificate', 'Reward handover', 'Wall of Fame post']
  },
  {
    id: 'end-success',
    nodeCode: 'EndSuccess',
    type: 'terminal',
    title: 'END: Standardized lean culture sustained',
    subtitle: 'Continuous improvement cycle complete',
    role: 'Plant Operations Culture',
    roleTone: 'ok',
    description: 'The improvement is locked into daily operations as standard practice.',
    keyInputs: ['Standardized process'],
    keyOutputs: ['Sustained lean culture']
  },
  {
    id: 'end-reject',
    nodeCode: 'EndReject',
    type: 'terminal',
    title: 'END (Rejected): Feedback logged',
    subtitle: 'Return to initiator with guidance',
    role: 'Committee Feedback',
    roleTone: 'danger',
    description: 'Kaizen is closed with explanatory feedback to help the initiator improve future submissions.',
    keyInputs: ['Committee feedback note'],
    keyOutputs: ['Closed with explanation']
  }
];

export const MERMAID_DIAGRAM_CODE = `graph TD
    Start([START: Idea Identification & Gemba Walk]) --> Step1[1. Log Kaizen Idea & Draft Sheet]
    Step1 -.-> Doc1[/Document: Kaizen Sheet KZ-2026/]
    Step1 --> Step2[2. Execute Physical Countermeasure]
    Step2 --> Dec1{Is Improvement Verified & Safe?}
    Dec1 -- NO: Refine Action --> Step2
    Dec1 -- YES: Verified --> DB[(Database: Kaizen Master Register)]
    DB --> Step3[3. CFT Committee Review & Star Scoring]
    Step3 --> Dec2{CFT Score Approved >15 Stars?}
    Dec2 -- NO: Rejected --> EndReject([END: Closed with Feedback])
    Dec2 -- YES: Approved --> Impact[4. 5M & Process Impact Assessment]
    Impact -.-> DocImpact[/Document: 5M Impact Sign-Off Sheet/]
    Impact --> Step4[5. Horizontal Deployment & Standardization]
    Step4 --> Step5[6. Monthly Best Kaizen Award Recognition]
    Step5 --> EndSuccess([END: Standardized Lean Culture Sustained])

    style Impact fill:rgb(255,241,242),stroke:rgb(244,63,94),stroke-width:3px,color:rgb(136,19,55)
    style Start fill:rgb(236,253,245),stroke:rgb(16,185,129),stroke-width:2px,color:rgb(6,78,59)
    style EndSuccess fill:rgb(236,253,245),stroke:rgb(16,185,129),stroke-width:2px,color:rgb(6,78,59)
    style Dec1 fill:rgb(250,245,255),stroke:rgb(168,85,247),stroke-width:2px,color:rgb(88,28,135)
    style Dec2 fill:rgb(238,242,255),stroke:rgb(99,102,241),stroke-width:2px,color:rgb(49,46,129)`;
