# PostgreSQL Backup & Restore Test Checklist (`ncm_db`)

## 1. Restore Procedure (Staging / Verification Target)

```powershell
# 1. Verify dump integrity against its .sha256 file
Get-FileHash C:\Backups\ncm_db\ncm_db_YYYYMMDD_HHMMSS.dump -Algorithm SHA256
Get-Content C:\Backups\ncm_db\ncm_db_YYYYMMDD_HHMMSS.dump.sha256

# 2. Create a clean verification database
createdb -h localhost -p 5432 -U ncm_user ncm_db_restore_test

# 3. Restore custom-format dump
pg_restore -h localhost -p 5432 -U ncm_user -d ncm_db_restore_test --no-owner --clean --if-exists C:\Backups\ncm_db\ncm_db_YYYYMMDD_HHMMSS.dump

# 4. Run Django migration check against restored DB
$env:DB_NAME="ncm_db_restore_test"
python manage.py migrate --check
```

## 2. Post-Restore Verification Checklist

- [ ] **Schema & Migrations:** `python manage.py migrate --check` exits `0` with no pending migrations.
- [ ] **Row Counts Match Source:** Compare counts for `ncm_items`, `ncm_quality_signoffs`, `ncm_final_dispositions`, `ncm_exit_records`, `ncm_gate_events`, `ncm_audit_logs`, `ncm_notifications`, and `ncm_report_artifacts`.
- [ ] **Atomic Counters Intact:** Verify `ncm_ncr_year_counters`, `ncm_capa_year_counters`, and `ncm_gatepass_year_counters` `last_seq` values are `>=` the max sequence in `ncm_items`, `ncm_quality_signoffs`, and `ncm_exit_records`.
- [ ] **Sign-Off Cryptographic Integrity:** Run `GET /api/v1/ncm/items/{id}/signoff/verify/` on at least 3 signed NCRs and confirm `verified: true, tampered: false`.
- [ ] **MinIO Object Key Alignment:** Verify `signature_storage_key` (`ncm/signatures/...`) and `storage_key` (`ncm/reports/...`) exist in MinIO bucket `kspg-media` and return valid presigned URLs.
- [ ] **Service Health:** Start Waitress on port `8007` against the restored DB and confirm `GET http://127.0.0.1:8007/api/v1/ncm/health/` returns `200 OK` (`db: "ok"`, `storage: "ok"`).
- [ ] **Cleanup:** Drop `ncm_db_restore_test` once verification passes (`dropdb ncm_db_restore_test`).
