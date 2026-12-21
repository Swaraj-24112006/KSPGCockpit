# Frontend Integration Contract (`NcmContext.tsx` → REST API)

Base URL (via IIS proxy): `https://cockpit.company.com/api/v1/ncm/`  
Base URL (local dev): `http://localhost:8007/api/v1/ncm/`  
All requests (except `/health/`, `/schema/`, `/docs/`) require `Authorization: Bearer <Cockpit HS256 JWT>`.

## 1. Workflow & NCR Functions (`NcmContext.tsx`)

| `NcmContext.tsx` Function | Method & Endpoint | Allowed NCM Roles | Request Payload | Response / Notes |
|---|---|---|---|---|
| `inwardScanRegister(params)` | `POST /items/inward-scan/` | Any active NCM role | `{"qr_code": "VORTEX:SN-88219:PA-8840-E:LOT-04B:PLANT1:MF04", "defect_category": "Electrical & Insulation Fail", "defect_description": "...", "severity": "Critical"}` (or explicit `serial_number` + `part_number`) | `201 Created` (`NcmItem` with `NCR-<year>-<seq>`, `version: 1`, `ageing_hours`). Returns `409` if serial already has an open NCR. |
| `recordInspection(ncrId, inspection)` | `POST /items/{id}/inspection/` | `qa_lead`, `mfg_engineer` | `{"version": 1, "visual_defect_confirmed": true, "measured_variance": "+0.45mm", "containment_action": "...", "notes": "...", "defect_category": "...", "severity": "..."}` | `200 OK` (`NcmItem`, status → `inspection_active`, `version` incremented). `409` on invalid state or stale `version`. |
| `addCftMessage(ncrId, message, proposedDisposition?)` | `POST /items/{id}/cft-messages/` | All NCM roles | `{"version": 2, "message": "Recommend rework", "proposed_disposition": "rework"}` (`proposed_disposition` optional: `rework`, `scrap`, `return_to_process`, `return_to_vendor`) | `201 Created` (`NcmItem`; first CFT message transitions `inspection_active` → `cft_in_review`). `409` on invalid state or stale `version`. |
| `updateFinalDispositionProposal(ncrId, disposition)` | `PUT /items/{id}/disposition/` | `qa_lead`, `mfg_engineer`, `plant_manager` | `{"version": 3, "type": "rework", "target_destination": "Rework Buffer · R-01", "routing_instructions": "...", "estimated_hours": "2.50", "estimated_cost": "300.00", "requires_capa_8d": true, "deviation_permit_number": ""}` | `200 OK` (`NcmItem`, status → `pending_qa_signoff`). `409` on invalid state/stale `version`; `403` after QA sign-off. |
| `signOffByQualityLead(ncrId, signOffData)` | `POST /items/{id}/signoff/` | `qa_lead` only | `{"version": 4, "comments": "Approved", "pin": "8842", "capa_case": "", "signature": "data:image/png;base64,..."}` | `200 OK` (`NcmItem`, status → `qa_approved`, MinIO PNG key `ncm/signatures/...`, presigned `signature_url`, SHA-256 `digital_certificate_hash`, auto `CAPA-<year>-<seq>` if `requires_capa_8d`). `403` on wrong role/PIN; `423` on 5-failure lockout; `429` throttled. |
| *(Tamper check)* | `GET /items/{id}/signoff/verify/` | All NCM roles | — | `200 OK` `{"signed": true, "verified": true, "tampered": false, "stored_hash": "...", "computed_hash": "...", "signature_url": "..."}` |
| `verifyAndProcessExitScan(qrCodeOrSerial)` | `POST /gate/exit-scan/` | `line_operator`, `qa_lead`, `plant_manager` | `{"identifier": "SN-88219", "notes": ""}` (QR, serial, or NCR number) | `200` `{"result": "allowed", "gate_pass_id": "GATEPASS-2026-0001", "destination": "...", "item": ...}` or `{"result": "duplicate", "idempotent": true, ...}`. `403` `{"result": "denied", "message": "GATE INTERLOCK TRIGGERED..."}` if unsigned. `404` `{"result": "unknown"}`. `429` throttled. |
| `escalateStagnantItem(ncrId)` | `POST /items/{id}/escalate/` | `qa_lead`, `plant_manager` | `{}` | `200 OK` (`NcmItem` with `urgent_escalated: true`, CFT escalation note, `stagnation_alert` notification). |
| `batchUpdateStatus` (inspection) | `POST /items/bulk/inspection/` | `qa_lead`, `mfg_engineer` | `{"ids": ["NCR-2026-0001", ...], "measured_variance": "...", "notes": "...", "versions": {"NCR-2026-0001": 1}}` (max 100 `ids`) | `200 OK` `{"total_requested", "succeeded_count", "skipped_count", "error_count", "results": [...]}` |
| `batchUpdateStatus` (disposition) | `POST /items/bulk/disposition/` | `qa_lead`, `mfg_engineer`, `plant_manager` | `{"ids": [...], "type": "rework", "target_destination": "...", "requires_capa_8d": false}` (max 100 `ids`) | `200 OK` per-item result list |
| `batchSignOffByQualityLead(ncrIds, data)` | `POST /items/bulk/signoff/` | `qa_lead` only | `{"ids": [...], "comments": "...", "pin": "8842", "signature": "data:image/png;base64,..."}` (max 100 `ids`) | `200 OK` per-item results; verifies PIN & PNG once, generates unique SHA-256 hash & CAPA per item. |
| `batchMoveToExit(ncrIds, options)` | `POST /items/bulk/exit/` | `line_operator`, `qa_lead`, `plant_manager` | `{"ids": [...], "notes": ""}` (max 100 `ids`; **never** auto-signs unsigned items) | `200 OK` per-item results (`status: "skipped", result: "denied"` for unsigned items). |

## 2. Masterdata, Alerts, Reports & Identity Endpoints

| `NcmContext.tsx` Feature | Method & Endpoint | Allowed Roles | Notes |
|---|---|---|---|
| Current user & NCM role | `GET /me/` | Authenticated | Returns `user_id`, `username`, `ncm_role`, `plant_id`, `badge_id`. |
| Set / change / verify sign-off PIN | `POST/PUT /pin/`, `POST /pin/verify/` | Authenticated | Locks for 15 min after 5 bad attempts (`423`). |
| Role assignments CRUD | `GET/POST/PATCH/DELETE /role-assignments/` | Cockpit `admin`, `superadmin` | Plant-scoped for `admin`. |
| Plants, Lines, Materials, Locations | `GET/POST/PATCH/DELETE /masterdata/{plants,lines,materials,locations}/` | Read: all; Write: `plant_manager`, `admin` | Soft-delete (`active=false`) only. |
| Material CSV bulk import | `POST /masterdata/materials/bulk-import/` | `plant_manager`, `admin` | Multipart `file` or `csv_content`; returns row-level validation report. |
| `updateCategoryThreshold` / `resetCategoryThresholds` | `GET/PATCH /masterdata/thresholds/`, `POST /masterdata/thresholds/reset/` | Read: all; Write: `qa_lead`, `plant_manager`, `admin` | Enforces `0 < warning_hours < critical_hours`. |
| `notifications`, `markNotificationAsRead`, `clearAllNotifications` | `GET /notifications/?since=<cursor>&unread=true`, `POST /notifications/{id}/read/`, `POST /notifications/read-all/` | All NCM roles | Role-filtered; per-user `NotificationRead` table. |
| `getAgeingStats` | `GET /dashboard/stats/` | All NCM roles | Counts per status, ageing buckets, SLA breach counts, avg ageing, total value at risk. |
| Live refresh polling feed | `GET /events/?since=<cursor>` | All NCM roles | Composite `<updated_at>|<id>` cursor; poll every 5–10s. |
| NCR Report & Hold Tag PDFs | `GET /items/{id}/report.pdf`, `GET /items/{id}/hold-tag.pdf` | All NCM roles | Versioned PDFs saved under `ncm/reports/<ncr_number>/`, returns 300s presigned URL (or `302` with `?redirect=1`). |
| Audit CSV export | `GET /export/audit.csv` | `qa_lead`, `plant_manager`, `mfg_engineer` | Streaming UTF-8 BOM CSV with filters and `?columns=...`. |
| Analytics charts | `GET /analytics/{summary,ageing-buckets,dwell-by-category,defect-pareto,cost-by-line,repeat-defect-lines}/` | All NCM roles | Plant-scoped JSON aggregations. |
