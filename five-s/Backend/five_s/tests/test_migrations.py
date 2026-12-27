from datetime import date, datetime, time
from zoneinfo import ZoneInfo

from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase


class ScheduleOccurrenceMigrationTests(TransactionTestCase):
    """Verify migration 0008 backfills occurrence auditor snapshots cleanly from Audit vs AuditSchedule."""

    def test_s2_migration_0008_backfills_completed_from_audit_and_open_from_schedule(self):
        executor = MigrationExecutor(connection)
        try:
            # Roll back to 0007 before adding S1/S2 fields
            executor.migrate([('five_s', '0007_capaticket_verification_escalation_tracking')])
            apps_0007 = executor.loader.project_state(
                [('five_s', '0007_capaticket_verification_escalation_tracking')]
            ).apps

            Zone = apps_0007.get_model('five_s', 'Zone')
            SubLine = apps_0007.get_model('five_s', 'SubLine')
            Photo = apps_0007.get_model('five_s', 'Photo')
            AuditSchedule = apps_0007.get_model('five_s', 'AuditSchedule')
            Audit = apps_0007.get_model('five_s', 'Audit')
            ScheduleOccurrence = apps_0007.get_model('five_s', 'ScheduleOccurrence')

            zone = Zone.objects.create(code='MF1', name='MF1 - Pumps', short_name='MF1')
            sub_line = SubLine.objects.create(zone=zone, code='MF1-MIG1', name='Migration Line 1')
            ov_photo = Photo.objects.create(
                object_key='five-s/MF1/overview/2026/12/mig-0008.jpg',
                kind='overview',
                uploader_user_id=50,
                uploader_username='aud_old',
                zone=zone,
                shift='A',
                content_type='image/jpeg',
                size_bytes=100,
            )

            sched = AuditSchedule.objects.create(
                code='PLN-MIG',
                zone=zone,
                sub_line=sub_line,
                auditor_user_id=52,
                auditor_username='aud_new',
                auditor_display_name='New Auditor',
                frequency='Daily',
                shift='A',
                due_time=time(8, 0),
                start_date=date(2026, 12, 20),
                active=True,
            )

            # Completed audit originally performed by aud_old before schedule was reassigned to aud_new
            old_audit = Audit.objects.create(
                code='AUD-MIG-01',
                date=date(2026, 12, 20),
                zone=zone,
                sub_line=sub_line,
                audit_type='PLANNED',
                shift='A',
                timing='Shift-Start',
                auditor_user_id=50,
                auditor_username='aud_old',
                auditor_display_name='Old Auditor',
                overview_photo=ov_photo,
                critical_gate_passed=True,
                raw_score_pct=95,
                effective_score_pct=95,
                status='GREEN',
                client_request_id='mig-0008-req-1',
            )

            ist = ZoneInfo('Asia/Kolkata')
            completed_occ = ScheduleOccurrence.objects.create(
                schedule=sched,
                due_date=date(2026, 12, 20),
                due_time=time(8, 0),
                due_at=datetime(2026, 12, 20, 8, 0, tzinfo=ist).astimezone(ZoneInfo('UTC')),
                shift='A',
                status='COMPLETED',
                audit=old_audit,
            )
            overdue_occ = ScheduleOccurrence.objects.create(
                schedule=sched,
                due_date=date(2026, 12, 21),
                due_time=time(8, 0),
                due_at=datetime(2026, 12, 21, 8, 0, tzinfo=ist).astimezone(ZoneInfo('UTC')),
                shift='A',
                status='OVERDUE',
            )
            upcoming_occ = ScheduleOccurrence.objects.create(
                schedule=sched,
                due_date=date(2026, 12, 22),
                due_time=time(8, 0),
                due_at=datetime(2026, 12, 22, 8, 0, tzinfo=ist).astimezone(ZoneInfo('UTC')),
                shift='A',
                status='UPCOMING',
            )

            # Run forward migration 0008
            forward_executor = MigrationExecutor(connection)
            forward_executor.migrate([('five_s', '0008_schedule_occurrence_auditor_and_watermark')])
            apps_0008 = forward_executor.loader.project_state(
                [('five_s', '0008_schedule_occurrence_auditor_and_watermark')]
            ).apps

            MigratedSchedule = apps_0008.get_model('five_s', 'AuditSchedule')
            MigratedOccurrence = apps_0008.get_model('five_s', 'ScheduleOccurrence')

            m_sched = MigratedSchedule.objects.get(pk=sched.pk)
            self.assertIsNone(m_sched.generated_through)

            m_completed = MigratedOccurrence.objects.get(pk=completed_occ.pk)
            self.assertEqual(m_completed.auditor_user_id, 50)
            self.assertEqual(m_completed.auditor_username, 'aud_old')
            self.assertEqual(m_completed.auditor_display_name, 'Old Auditor')

            for open_id in (overdue_occ.pk, upcoming_occ.pk):
                m_open = MigratedOccurrence.objects.get(pk=open_id)
                self.assertEqual(m_open.auditor_user_id, 52)
                self.assertEqual(m_open.auditor_username, 'aud_new')
                self.assertEqual(m_open.auditor_display_name, 'New Auditor')
        finally:
            MigrationExecutor(connection).migrate([('five_s', '0008_schedule_occurrence_auditor_and_watermark')])
