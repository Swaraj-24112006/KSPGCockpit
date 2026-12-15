# Frontend unnecessary-text audit

Branch: `feature/design-migration-stage4` · Scope: `Frontend/src` excluding `mps` · 58 files with flags, 235 flagged items.

**Categories**
- **A** – `<PageHeader description="…">` subtitle under a page title (remove the `description` prop; same as your Kaizen Tracker example)
- **B** – `subtitle=` / helper prop on a card or modal (instruction/explanation under a chart title)
- **C** – paragraph/span placed directly under a heading that only explains the heading
- **D** – status / sync / data-source chips (Pre-2026 baseline, Live DB, Synced time, PostgreSQL labels)
- **E** – long explanatory paragraphs (*review*: some are real instructions or empty states; confirm before removal)

Items excluded on purpose (not flagged): print sheets & certificates, error/access-denied screens, flowchart node labels, empty states, form field labels, camera mock dialogs.

## Priority 1: the dashboard header strip (your example, found in two places)

Remove the whole row of badges above the `<h1>`; keep the h1 itself (and consider shortening it to just the module name).

| File | Lines | Remove |
|---|---|---|
| `src/dashboard/Dashboard.tsx` (Kaizen dashboard) | ~1077-1092 | Eyebrow "EXECUTIVE KAIZEN ANALYTICS & INSIGHTS", "Pre-2026: Hardcoded Baseline (n Yrs)", "2026+: Live Real-Time DB (n Sheets)", "Synced hh:mm:ss" |
| `src/ppsr/PpsrDashboard.tsx` (PPSR dashboard) | ~1409-1428 | Eyebrow "EXECUTIVE PPSR 8D ANALYTICS & INSIGHTS", "Pre-2026: Static Baseline (n Yrs)", "2026+: Live DB (n 8D Reports)", "Synced hh:mm:ss", and the `syncError` span if you do not want it shown |

Also on both dashboards: the "Pre-2026 Historical Data Template" button (Dashboard ~1131, PpsrDashboard ~1472) and the "Pre-2026 Static:" legend chips.
Note: the template/upload modals further down (Dashboard ~2770-3120, PpsrDashboard ~3490-3840) are working features, not just text. Only remove them if you also want the feature gone.

## Priority 2: PageHeader descriptions (13 screens)

Delete the `description` prop (or make `PageHeader` stop rendering it, which fixes all screens at once in `src/ui/PageHeader.tsx` line ~25).

## Full per-file list

## SuperAdmin

### `src/SuperAdmin/SuperAdminDashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 1170 | A | User accounts, module role assignments, and session audit logs. |
| 2346 | E | Assign users to functional roles across Demand Planning, Supply & Buyer Procurement, Shop Floor Execution, and Plant Management. |
| 2865 | E | Assign users to functional roles across Coordinator (Full Access to all Master, Dashboard & Execution tabs) and Operator (Strictly limited to the Fill Checklist |
| 3562 | C | Permissions are derived strictly from backend state. Each user has exactly one role per active module (Kaizen, 5S, PPSR, Safety Desk), scoped to their designate |
| 3573 | E | Platform-wide user management, role assignments, forced password changes, instant session revocation, and security audit inspection. |
| 3587 | E | Approval, CFT assignment, verification gating, rework requests, and lifecycle transitions for their module. |
| 3601 | E | Reviewing suggestions, qualitative scoring, feasibility ratings, and action item completion. |
| 3615 | E | Draft creation, photo upload, idea submission, and tracking progress of own submitted records. |
| 3874 | C | Only username, employee ID and password are required. All other fields are optional. |
| 4187 | C | Only modified fields are sent. Blank values remain unchanged. |
| 5061 | C | Master Production Schedule & Inventory Role Mapping |
| 5362 | C | Daily Work Management (DWM) Role-Based Access Control |

## cft

### `src/cft/CftMonthlyAwards.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 657 | A | Evaluate approved Kaizens and calculate monthly plant winners. |
| 684 | D | SINGLE-SCREEN EVALUATION DESK • POSTGRESQL CONNECTED |
| 691 | C | Rate Kaizens in real-time with present CFT reviewers and calculate department winners instantly on a single screen with database persistence. |
| 950 | D | Ratings: 1 (Minimal) to 5 (Outstanding) • Saved in PostgreSQL |
| 963 | D | Ratings: 1 (Minimal) to 5 (Outstanding) • Saved in PostgreSQL |

## checklist

### `src/checklist/ChecklistModule.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 322 | A | Daily operator machine checks, deviation logging, and plant readiness. |

### `src/checklist/components/CoordinatorAdmin.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 302 | C | Per-employee audit matrix, evidence inspection, and compliance reporting |

### `src/checklist/components/Dashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 208 | C | Real-time monitoring of all station checklists & Pokayoke error-proofing for |
| 311 | C | Live log of all out-of-standard points and Pokayoke failures requiring station stop & corrective action |

### `src/checklist/components/DeviationModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 76 | C | Rule: If check point / Pokayoke is NOT OK, stop station and log countermeasure. |

### `src/checklist/components/MasterPortal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 513 | C | Assigned coordinator tool: Walk down to physical shopfloor machines, enter their specific TPM & Pokayoke checklists, and attach authentic visual standard eviden |
| 1087 | C | Choose a machine from the left panel or click "+ Add Machine" to create a new physical station. |
| 1105 | C | Register physical machine to plant hierarchy |

### `src/checklist/components/Navbar.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 56 | C | Digital Shopfloor Verification |

### `src/checklist/components/OperatorChecklist.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 1207 | C | Configure station for inspection |

## dashboard

### `src/dashboard/Dashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 1081 | D | Pre-2026: Hardcoded Baseline ( Yrs) |
| 1085 | D | 2026+: Live Real-Time DB ( Sheets) |
| 1089 | D | Synced |
| 1131 | D | Pre-2026 Historical Data Template |
| 1413 | C | Highest density &amp; verified savings across plant zones |
| 1508 | D | Pre-2026 Static: |
| 1616 | B | Navy bars = Pre-2026 Static Template Data · Teal bar = 2026 Live Shopfloor Data |
| 1751 | B | Benchmarking employee participation density against the 1.50 World-Class Target |
| 1858 | B | Click any bar to drill down: Minifactory → Production Line → Machine/Station → Employee |
| 1992 | B | Click any slice or pill below to cross-filter the entire dashboard |
| 2265 | B | Click any employee bar to cross-filter the dashboard or inspect their full-screen dossier |
| 2398 | B | Click any row to filter or click 'Dossier' for full-screen portfolio |
| 2479 | B | Click any Minifactory → Production Area → Station to trace Kaizen ROI & open sheets |
| 2594 | B | Click any Department row to cross-filter the dashboard |
| 2673 | B | Synchronized with all active filters, Toppers podium selections, and hierarchy drill paths |
| 2774 | D | 2026 GO-LIVE DATA ARCHITECTURE Pre-2026 Static Historical Baseline vs. 2026+ Live Operational Stream |
| 2777 | D | Pre-2026 Static Historical Baseline vs. 2026+ Live Operational Stream |
| 2809 | C | Since this application goes live in 2026 , all data prior to 2026 (2021–2025) is treated as a static historical baseline. Download the pre-formatted CSV templat |
| 2818 | D | Download Pre-2026 CSV Template |
| 2826 | D | STEP 2 · UPLOAD STATIC PRE-2026 DATA |
| 2832 | C | Upload your edited CSV file here. All Year-on-Year charts, Kaizen per Employee benchmarks, and historical savings comparisons will update immediately. |
| 2849 | D | Select &amp; Upload Pre-2026 CSV File |
| 2863 | C | From 2026 onwards , no manual upload is required. Every Kaizen sheet submitted or approved in the live tracker automatically feeds the 2026 YTD (Live) series. |
| 2888 | C | Modify any pre-2026 historical year below and click &ldquo;Save &amp; Apply Baseline&rdquo; to update the dashboard immediately. |
| 2916 | D | Add Pre-2026 Year |
| 3120 | D | Save &amp; Apply Pre-2026 Baseline |

### `src/dashboard/EmployeeKaizenChart.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 160 | E | Recognizing shop-floor champions driving lean culture, continuous improvement density, and validated cost savings across all plant departments. |
| 503 | C | Top 8 contributors ranked by |

### `src/dashboard/ExecutiveAnalyticsBoard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 383 | C | Validated annual cost savings and cost avoidance trajectory |

### `src/dashboard/common/SfcPowerBiShared.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 887 | B | Click slice or row to cross-filter canvas |

## dwm

### `src/dwm/DwmDashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 451 | A | Operator machine checklists, pokayoke verification, and shift production boards. |
| 468 | C | Standardized plant operations hub: operator machine checklists, initial setup &amp; teardown inspection reports, and shift-level production tracking. |
| 713 | E | The Daily Work Management (DWM) ecosystem consolidates five key operational modules: |
| 730 | D | Hourly Production: Real-time takt pacing, micro-stops, and bottleneck alerts. |

## ford

### `src/ford/FordTraceabilityModule.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 339 | A | Finished-goods packaging, dispatch, sister concern marriage, and QA containment. |

### `src/ford/components/Actor1Packaging.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 520 | C | Scan product items to reach packing capacity and trigger Mother QR label generation |
| 710 | E | You can also use physical USB/Bluetooth barcode guns, manual entry, or the &quot;Scanner Window&quot; dialog. |
| 757 | E | Use physical USB scanner gun, camera, or click &quot;Simulate 1 Scan&quot; / &quot;Fill to Capacity&quot; to begin. |
| 820 | C | READY TO PRINT |
| 824 | E | Generate box-level Mother QR code and produce printable labels (carton label + unique serial ID stickers). |
| 871 | C | Categorized strictly by lifecycle status: In Warehouse ➔ Intransit / Sister Concern Warehouse ➔ In Transit / Delivered to Customer. |

### `src/ford/components/Actor2Dispatch.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 532 | E | No boxes added yet. Scan Mother QR above or check boxes from the available inventory table below. |
| 564 | C | Select available boxes to marry with current invoice or scan barcode. |
| 600 | E | Pack new finished goods boxes right now without switching tabs: |
| 682 | C | SAP & Marriage Audit |
| 785 | C | Workflow: 1. In Warehouse &rarr; 2. In Transit / Delivered to Customer (Direct Sale) \| Intercompany: Intransit / Sister Concern Warehouse &rarr; In Transit / D |
| 873 | C | KSPG Automotive India Pvt. Ltd. (Takwe Plant) &bull; Live Status Audit |
| 986 | C | VDA-Compliant Packing Logs |
| 1070 | B | For dispatch marriage with customer and SAP invoice |

### `src/ford/components/Actor4QA.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 274 | E | Customer shares defective QR code from part stamping or vehicle warranty return. |
| 446 | C | Select suspected serial numbers to trigger automated quality quarantine emails to customers. |
| 500 | C | Please verify the FG QR serial code or adjust the production date range filter above. |
| 631 | C | QMS Audit Trail |
| 703 | B | Search customer-reported finished good |

### `src/ford/components/AuditTrail.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 220 | C | Immutable digital ledger of all workflow actions, package scans, and dispatch lifecycle transitions |

### `src/ford/components/ContainmentEmailModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 131 | C | Electronic quarantine notice sent to for serial numbers. Audit trail recorded in Quality Management System. |
| 142 | E | This notification will alert the customer quality head to freeze stock and isolate suspected lots immediately. |

### `src/ford/components/DatalogicScannerDiagnosticsModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 162 | E | End-to-End Automotive 2D Barcode & QR Code Integration Hub |
| 297 | C | Point your corded Datalogic Gryphon GD4500 imager directly at any of the 2D codes below and pull the trigger. The scanner will illuminate with its red aimer, de |
| 483 | C | The GD4500 corded imager works out of the box in USB Keyboard Wedge mode with zero drivers needed. To ensure optimal performance in automotive traceability, the |
| 495 | C | 1. Plug the Datalogic Gryphon GD4500 USB cable into your workstation. 2. Scan the Restore USB Keyboard Default barcode from the Datalogic Quick Reference Guide. |
| 507 | C | 1. Scan the USB-COM Mode programming barcode on the scanner. 2. Click the Connect USB-COM Port button in this modal. 3. Select the Datalogic device from the bro |
| 533 | C | Capture background keystroke bursts from GD4500 USB |
| 546 | C | Remove ]d1, ]Q1, ]C0 prefixes from decoded payloads |
| 559 | C | Extract pure serials from Ford AIAG, GS1, and JSON formats |
| 572 | C | Play authentic Datalogic 1800Hz-2400Hz frequency chime |
| 585 | C | Visual feedback simulating the physical green spot |
| 600 | E | Max delay between characters to separate scanner from human typing |

### `src/ford/components/MasterDataModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 119 | C | Configure finished goods part specifications, box packaging capacities, and customer master |
| 189 | E | Each product maintains its designated Box Capacity used by Actor 1 for automated Mother QR packaging. |
| 321 | E | Customers mapped for Direct OEM dispatch (Actor 2) and Sister Concern intercompany transfer (Actor 3). |

### `src/ford/components/MotherQRLabelModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 109 | C | Box Complete ( / Pcs) |
| 201 | E | Generating high-density QR codes for box and all serial units... |
| 327 | C | Store directly inside carton with packed automotive components |
| 422 | C | Printable adhesive part labels with unique serial IDs to affix onto each automotive component |

### `src/ford/components/ScannerModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 268 | E | Point your corded Datalogic GD4500 2D handheld imager at the code. High-speed USB Wedge and WebSerial are active with auto-capture and AIM ID filtering. |
| 377 | E | Click any available item code below to simulate an instant scan: |

## kaizen

### `src/kaizen/KaizenImpactModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 310 | C | Consolidated single-sheet evaluation for 5M Changes , Safety Risk , PFD , and PFMEA updates. |

### `src/kaizen/KaizenModule.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 84 | A |    |
| 135 | C | Click on any entry row to inspect, print, or review its complete Kaizen sheet. |

### `src/kaizen/KaizenPresentationMode.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 695 | C | Classify this shopfloor proposal and record official audit figures directly. |

### `src/kaizen/KaizenReviewBoard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 217 | C | Evaluate PQCDSM metrics, audit cost savings (₹), assign Kaizen vs Good Point status, and execute 5M/Safety impact closures. |
| 804 | C | 🔍 Click photo to Zoom |
| 837 | C | 🔍 Click photo to Zoom |
| 931 | C | Classify as Kaizen or Good Point, set cost savings (₹), and log remarks. |
| 1092 | E | Manage 5M changes, Safety, PFD/PFMEA updates & assign helpers. |

### `src/kaizen/KaizenSheetForm.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 756 | C | Paste images with |
| 1058 | C | Estimated Cost Savings: |

### `src/kaizen/KaizenSpreadsheet.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 693 | E | Manage 5M changes, Safety, PFD/PFMEA updates & assign helpers. |

### `src/kaizen/MyDrafts.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 97 | C | Continue working on your saved improvement proposals. Incomplete sheets are kept securely in draft status until all compulsory fields and photos are completed. |

### `src/kaizen/OpenImpactTracker.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 188 | C | Track, assign, and verify 5M (Man, Machine, Material, Method, Measurement), Safety & Horizontal Deployment impact items derived from Kaizens. |

## modules/fiveS

### `src/modules/fiveS/FiveSAudits.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 95 | A | Audit scores for sort, set in order, shine, standardize and sustain. |
| 155 | C | The standard every audit area is scored against. |

## modules/landing

### `src/modules/landing/LandingDialogs.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 52 | E | Use KSPG Cockpit to open plant operations modules assigned to your role: |
| 81 | E | Select Cockpit in the top bar from any workspace to return to this launcher. |

### `src/modules/landing/LandingPage.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 170 | A | Select an operations workspace to record, review, or track plant activity. |

## modules/login

### `src/modules/login/ForgotPasswordModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 302 | E | Enter your username or employee ID to receive a 6-digit verification code at your registered email address. |
| 326 | E | Enter the 6-digit code sent to your registered email address. |

### `src/modules/login/LoginPage.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 109 | C | Enter your operator ID or plant username to open your assigned modules. |
| 179 | E | Internal KSPG plant operations system. Contact your plant administrator if you need module access. |

## ppsr

### `src/ppsr/PPSRMonthlyAwards.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 361 | C | Rate and celebrate closed Practical Problem Solving Reports (PPSR) with real-time scoring, Red X root cause verification, and official certificate generation. |
| 435 | C | Click any member badge to toggle their attendance for this scoring session. |
| 550 | C | Score each PPSR from 1 to 5 stars. Ratings immediately update the winners leaderboard below. |
| 714 | C | Computed from the active CFT review matrix for . Click "Generate Certificate" to print or save official certificate. |

### `src/ppsr/PpsrDashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 1413 | D | Pre-2026: Static Baseline ( Yrs) |
| 1415 | D | 2026+: Live DB ( 8D Reports) |
| 1417 | D | 2026+: Live DB ( 8D Reports) |
| 1421 | D | Synced |
| 1472 | D | Pre-2026 Historical Data Template |
| 1596 | D | Showing Pre-2026 Historical Static Baseline ( ) — closed 8Ds · Top Solver: |
| 1597 | D | Showing Pre-2026 Historical Static Baseline ( ) — closed 8Ds · Top Solver: |
| 1793 | C | Highest 8D resolution volume ( closed) &amp; cost avoidance |
| 1857 | E | No audited cost savings logged in active scope yet. |
| 1886 | D | Pre-2026 Static: |
| 2007 | B | Navy bars = Pre-2026 Static Template · Teal bar = Live Shopfloor Data from PostgreSQL |
| 2149 | B | Comparing audited post-countermeasure defect % against the ≤ 0.50% World-Class Target |
| 2258 | B | Blue = PPSR Opened (Final Submission Date) · Teal = PPSR Closed (Committee Sign-Off Date) · Scoped by Plant, 6M & Leader |
| 2473 | B | Click any bar to drill down: Plant → Line / Station → Product / Component → Project Leader |
| 2613 | B | Click any slice or pill below to cross-filter the entire dashboard |
| 2887 | B | Click any leader bar to cross-filter the dashboard or inspect their full-screen dossier |
| 3026 | B | Click any row to filter or click 'Dossier' for full-screen portfolio |
| 3114 | B | Click any Plant Zone → Line / Station → 8D Sheet to trace Red-X root cause & savings |
| 3238 | B | Click any Plant row to cross-filter the dashboard |
| 3324 | B | Synchronized with all active filters, Toppers podium selections, and hierarchy drill paths |
| 3495 | D | 2026 GO-LIVE DATA ARCHITECTURE Pre-2026 Static Historical Baseline vs. 2026+ Live Operational Stream |
| 3498 | D | Pre-2026 Static Historical Baseline vs. 2026+ Live Operational Stream |
| 3529 | C | Since this application goes live in 2026 , all 8D problem-solving data prior to 2026 (2021–2025) is maintained as a static historical baseline. Download the pre |
| 3538 | D | Download Pre-2026 CSV Template |
| 3546 | D | STEP 2 · UPLOAD STATIC PRE-2026 DATA |
| 3552 | C | Upload your edited CSV file here. All Year-on-Year 8D closure charts, residual defect rate benchmarks, and historical savings comparisons will update immediatel |
| 3569 | D | Select &amp; Upload Pre-2026 CSV File |
| 3583 | C | From 2026 onwards , no manual upload is required. Every 8D PPSR report initiated or closed in PostgreSQL automatically feeds the 2026 YTD (Live) series. |
| 3610 | C | Modify any pre-2026 historical year below and click &ldquo;Save &amp; Apply Baseline&rdquo; to update the dashboard immediately. |
| 3637 | D | Add Pre-2026 Year |
| 3837 | D | Save &amp; Apply Pre-2026 Baseline |

### `src/ppsr/PpsrMyDrafts.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 82 | C | Continue working on your saved problem-solving reports. Drafts are kept securely until you're ready to submit. Only submitted reports appear in the Committee Re |
| 235 | E | Note: Drafts are only visible to you. They will appear in the Committee Review Board and PPSR Register only after you submit (Compile & Initiate) the report. |

### `src/ppsr/PpsrPresentationMode.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 721 | C | Immediate Sorting & Non-Conformity Controls |
| 918 | C | Root Cause Elimination Roadmap |
| 1130 | C | Deployment to Sister Lines & Complexes |
| 1180 | C | Select official review decision. Requesting re-work will notify the initiator with notes to resolve before final closure. |

### `src/ppsr/PpsrReviewBoard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 452 | C | Click "Review Decision" to open steering committee audit modal, record approvals, or update metrics. |
| 1082 | C | Log and track daily/weekly PPSR sprint minutes, reviewed items, and immediate CFT decisions. |

### `src/ppsr/PpsrSheetInspect.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 168 | C | Practical Problem Solving Report (PPSR Protocol) |
| 399 | C | BE Step 4a |
| 647 | C | Protection of the successful solution (FMEA, Control Plan, instructions, training) |
| 691 | C | Transfer of the solution to other products / processes / plant sites |

### `src/ppsr/PpsrSystem.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 974 | A | 8D containment, root-cause investigation, committee review, and read-across. |
| 1443 | C | Choose between entering initial defect trend data (generates initial baseline graph) or uploading photo evidence. |
| 1484 | E | Input dates/days and defect counts. The baseline graph below updates automatically. |
| 1548 | D | Initial Defect Baseline Chart (Generated Graph) Real-time Plot ( stages) |
| 1550 | D | Real-time Plot ( stages) |
| 1740 | C | Protect the customer or downstream operations within 24 hours of discovery. |
| 1843 | C | Choose between the classical Ishikawa (6M) Fishbone or the structured PSQ (Problem Solving Question) Project Definition Elimination Tree to isolate the Big X. |
| 2243 | C | Eliminate the technical and systemic root cause permanently. |
| 2341 | C | Choose between entering defect reduction data (generates trend graph) or uploading photo evidence. |
| 2393 | E | Input dates/days and defect counts. The trend graph below updates automatically. |
| 2457 | D | Defect Reduction Trend Chart (Generated Graph) Real-time Plot ( stages) |
| 2459 | D | Real-time Plot ( stages) |
| 2579 | C | Locks standard practices to prevent relapse. |
| 2661 | C | Shares the lesson learned across other parallel lines, plants, or machinery. |

### `src/ppsr/PsqEliminationTree.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 836 | C | Test BOB unit (Best of Best) vs WOW unit (Worst of Worst) 3 times with the exact same measurement gauge. |
| 969 | C | Disassemble BOB &amp; WOW completely and re-assemble with same original parts (no swapping). |
| 1078 | C | Swap one component from WOW unit into BOB unit. If BOB becomes WOW, the swapped part is the Red X root cause! |

### `src/ppsr/StandardWorksheetEditor.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 275 | E | 💡 How Standard Worksheet Drives the Elimination Tree: |
| 279 | E | Fill the standard process operations, tolerances, and BOB (Good) vs WOW (Bad) observations. Mark non-contributing rows as &quot;Eliminated ❌&quot; and the root  |

## redflag

### `src/redflag/RedFlagSystem.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 262 | C | 1. Anyone can raise on anyone • 2. QA serves as official Custodian • 3. Points kept open until 3-month sustenance is achieved. |
| 457 | A | Shop floor quality escalation, containment, root cause, and 90-day sustenance. |
| 656 | C | IATF 16949 Sustenance Rule |
| 660 | E | Every Red Flag remains in OPEN status after immediate containment and CAPA until 90 continuous days pass without recurrence. Audits must be logged at 30, 60, an |

### `src/redflag/components/RedFlagActionModal.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 697 | E | SFC Governance: Anyone can raise a Red Flag on any department. QA is the custodian. |
| 700 | E | The Originator registers the observation; QA Custodian oversees containment, cross-functional root cause analysis, and ensures point remains OPEN until 3-month  |
| 786 | E | QA Custodian monitors sustenance checks and signs final closure. |
| 1130 | E | Instead of disconnected silos, systemic red flags can spawn an 8D PPSR problem-solving project, generate a Kaizen poka-yoke sheet, or link to a 5S contamination |
| 1144 | C | For chronic, high-cost, or critical defects requiring full 8D team facilitation and root cause analysis. |
| 1184 | C | To design out the defect through shopfloor Poka-Yoke, jig modification, or error-proofing countermeasure. |
| 1224 | C | If caused by workplace clutter, machine oil/coolant mist leakages, or source of contamination. |
| 1402 | E | Mandatory Rule: Keep Red Flag Point OPEN until 3-Month Sustenance is Achieved |
| 1405 | E | IATF 16949 &amp; Shop Floor Control standard dictates that corrective actions cannot be closed immediately. The incident must remain OPEN under Sustenance for 9 |
| 1867 | E | IATF rule requires keeping the point OPEN until 3-month (90 days) sustenance is achieved with zero recurrence. As Plant Head , please provide the formal justifi |

### `src/redflag/components/RedFlagDashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 679 | E | Originator spots defect, uploads Point-of-Defect Photo (T0) , and assigns Target Person. |
| 702 | C | / ( Open) |
| 743 | E | Quality verifies T0 vs T1 photos, approves quarantine, and governs 30/60/90-day sustenance. |

### `src/redflag/components/RedFlagPresentationMode.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 761 | E | Shift containment SLA (&lt;2h): 100% sorting, suspect lot quarantine in Red Tag bay, and uploading the Containment Photo (T1) . |
| 916 | C | Systemic Root Cause Elimination |
| 1014 | E | Under IATF 16949 SFC governance, the Red Flag point must remain OPEN for 90 continuous days. Quality Custodian conducts audits at Month 1 (30 days), Month 2 (60 |
| 1038 | E | Shift trials verification &amp; first-off sample check with 0 recurrence. |
| 1069 | E | Gemba audit verifying standard SOP adherence &amp; poka-yoke functioning. |
| 1100 | E | Final QA Custodian sign-off confirming zero recurrence for official closure. |

### `src/redflag/components/RedFlagSheetForm.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 809 | E | Stage 1: Initiator ➔ Stage 2: Containment Action ➔ Stage 3: Root Cause &amp; CAPA ➔ Stage 4: Quality Verification |
| 956 | E | Only a Red Flag Initiator or Red Flag Coordinator can create/raise new Stage 1 Red Flags. Action Owners and Quality Reviewers cannot initiate Red Flags on behal |
| 983 | E | Anyone can raise on anyone. As the Initiator , log the non-conformance, upload the compulsory Point-of-Defect Photo (T0) , and assign the Target Person . Contai |
| 1013 | C | Anyone On Anyone Rule |
| 1342 | E | Executed by Target Person . Take immediate containment action, isolate suspect WIP in Red Hold Bay, and capture Containment Photo (T1) to capture the time gap. |
| 1635 | E | Executed by Target Person / Cross-Functional Team . Conduct drill-down 5-Why RCA, deploy systematic permanent poka-yoke countermeasure, and complete engineering |
| 1827 | E | QA serves as official Custodian. Verify T0 vs T1 photos, approve containment &amp; CAPA, and govern the mandatory 3-month (30/60/90-day) zero-recurrence sustena |

### `src/redflag/components/common/SfcPowerBiShared.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 887 | B | Click slice or row to cross-filter canvas |

## safety

### `src/safety/SafetyModule.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 60 | C | The EHS Safety Desk, Heinrich Pyramid Dashboard, and Near-Miss registers are secure plant modules. Please log in with your employee credentials to proceed. |

### `src/safety/components/SafetyIncidents.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 475 | C | 1) Safety Observations (Initiator raises till Before Condition → Safety Coordinator assigns Category A/B/C and 5-Why CAPA). 2) Near-Miss Incident Register (Init |
| 621 | A |    |
| 842 | E | Only the Medical Officer (OHC) can create and submit Accident &amp; Medical reports. |

### `src/safety/components/safety/AccidentFishboneDiagram.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 592 | C | ● Identified Cause ○ Not Identified |

### `src/safety/components/safety/AccidentSubmodule.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 913 | C | Mandatory 5-Why Drilldown |

### `src/safety/components/safety/RiskAssessmentMatrix.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 730 | C | Based on clicked cell (L × S ) |

## sfc

### `src/sfc/SfcDashboard.tsx`

| Line | Cat | Text to remove |
|---|---|---|
| 509 | C | Real-time operational workspace for continuous kaizen improvements, root-cause 8D problem solving, 5S workplace audits, immediate quality red flags, and zero-ha |
| 530 | A | Kaizen, PPSR 8D, 5S auditing, red flags, and EHS safety workspace. |
| 618 | C | Cross-Functional Team (CFT) monthly meeting where all approved Kaizens and closed PPSR problem-solving reports are evaluated. Committee members cast votes to de |
| 716 | E | The Shop Floor Control (SFC) ecosystem provides 5 interconnected manufacturing execution apps: |

