import csv
import datetime
import io
from decimal import Decimal
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework import status

from core.models import (
    BOMFGHeader,
    DeliveryScheduleChangeLog,
    LineCapacityMaster,
    UploadBatch,
    WeekDefinition,
)


@pytest.mark.django_db
class TestLineCapacityMaster:
    """
    Phase 1 — LineCapacityMaster model, migration check, CRUD API,
    CSV upload/export, template download, and Production-only write guard.
    """

    def test_no_pending_migrations(self):
        # Verifies 0013_linecapacitymaster matches models.py with no missing changes
        call_command('makemigrations', 'core', check=True, dry_run=True, verbosity=0)

    def test_create_derives_line_and_mini_factory_and_efficiency_fallback(self, api_client):
        fg = BOMFGHeader.objects.create(
            fg_code='7.06496.03.0',
            fg_description='Vacuum Pump Panther 2.0L',
            mini_factory='Pumps_Division',
            line='Line-1',
            uom='PC',
        )

        # Create without efficiency -> stored as NULL, falls back to 80%
        res = api_client.post(
            '/api/capacity/master/',
            data={'fg_code': fg.fg_code, 'max_output_per_hr': 100},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert res.status_code == status.HTTP_201_CREATED, res.data
        data = res.json()

        assert data['fg_code'] == '7.06496.03.0'
        assert data['fg_description'] == 'Vacuum Pump Panther 2.0L'
        assert data['mini_factory'] == 'Pumps_Division'
        assert data['line'] == 'Line-1'
        assert float(data['max_output_per_hr']) == 100.0
        assert data['efficiency'] is None
        assert float(data['effective_efficiency']) == 80.0
        assert float(data['effective_output_per_hr']) == 80.0

        # Updating BOMFGHeader.line / mini_factory updates capacity readback automatically
        fg.line = 'Line-2'
        fg.mini_factory = 'Oil_Division'
        fg.save()

        get_res = api_client.get(f'/api/capacity/master/{fg.fg_code}/')
        assert get_res.status_code == status.HTTP_200_OK
        assert get_res.json()['line'] == 'Line-2'
        assert get_res.json()['mini_factory'] == 'Oil_Division'

    def test_crud_list_filter_update_and_delete(self, api_client):
        fg1 = BOMFGHeader.objects.create(
            fg_code='7.06496.03.0',
            fg_description='Panther VP',
            mini_factory='MF-1',
            line='Line-1',
        )
        fg2 = BOMFGHeader.objects.create(
            fg_code='7.09629.01.0',
            fg_description='FAM-B',
            mini_factory='MF-2',
            line='Line-2',
        )
        LineCapacityMaster.objects.create(fg=fg1, max_output_per_hr=Decimal('120.00'), efficiency=Decimal('85.00'))
        LineCapacityMaster.objects.create(fg=fg2, max_output_per_hr=Decimal('80.00'), efficiency=None)

        # Unpaginated list & filtering
        list_res = api_client.get('/api/capacity/master/?paginate=false')
        assert list_res.status_code == status.HTTP_200_OK
        assert len(list_res.json()) == 2

        line_res = api_client.get('/api/capacity/master/?paginate=false&line=Line-1')
        assert len(line_res.json()) == 1
        assert line_res.json()[0]['fg_code'] == '7.06496.03.0'

        mf_res = api_client.get('/api/capacity/master/?paginate=false&mini_factory=MF-2')
        assert len(mf_res.json()) == 1
        assert mf_res.json()[0]['fg_code'] == '7.09629.01.0'

        search_res = api_client.get('/api/capacity/master/?paginate=false&search=FAM-B')
        assert len(search_res.json()) == 1

        # Partial update
        patch_res = api_client.patch(
            f'/api/capacity/master/{fg2.fg_code}/',
            data={'efficiency': 90, 'max_output_per_hr': 110},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert patch_res.status_code == status.HTTP_200_OK
        assert float(patch_res.json()['efficiency']) == 90.0
        assert float(patch_res.json()['effective_efficiency']) == 90.0
        assert float(patch_res.json()['effective_output_per_hr']) == 99.0

        # Delete
        del_res = api_client.delete(
            f'/api/capacity/master/{fg2.fg_code}/',
            HTTP_X_MPS_ROLE='production',
        )
        assert del_res.status_code == status.HTTP_200_OK
        assert not LineCapacityMaster.objects.filter(fg_id=fg2.fg_code).exists()

    def test_validation_rejects_bad_values(self, api_client):
        fg = BOMFGHeader.objects.create(
            fg_code='7.06496.03.0',
            fg_description='Panther VP',
            line='Line-1',
        )

        res_bad_output = api_client.post(
            '/api/capacity/master/',
            data={'fg_code': fg.fg_code, 'max_output_per_hr': 0},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert res_bad_output.status_code == status.HTTP_400_BAD_REQUEST

        res_bad_eff = api_client.post(
            '/api/capacity/master/',
            data={'fg_code': fg.fg_code, 'max_output_per_hr': 100, 'efficiency': 120},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert res_bad_eff.status_code == status.HTTP_400_BAD_REQUEST

    def test_rbac_production_only_writes_all_roles_can_view(self, api_client):
        fg = BOMFGHeader.objects.create(
            fg_code='7.06496.03.0',
            fg_description='Panther VP',
            line='Line-1',
        )
        LineCapacityMaster.objects.create(fg=fg, max_output_per_hr=Decimal('100.00'))

        # All four MPS roles + admin can read
        for role in ('demand_planner', 'supply_planner', 'production', 'management', 'admin'):
            assert api_client.get('/api/capacity/master/', HTTP_X_MPS_ROLE=role).status_code == status.HTTP_200_OK
            assert api_client.get('/api/capacity/master/export-csv/', HTTP_X_MPS_ROLE=role).status_code == status.HTTP_200_OK
            assert api_client.get('/api/capacity/master/template/', HTTP_X_MPS_ROLE=role).status_code == status.HTTP_200_OK

        # Non-production roles cannot mutate (even admin is read-only)
        for readonly_role in ('demand_planner', 'supply_planner', 'management', 'admin'):
            patch_res = api_client.patch(
                f'/api/capacity/master/{fg.fg_code}/',
                data={'max_output_per_hr': 150},
                format='json',
                HTTP_X_MPS_ROLE=readonly_role,
            )
            assert patch_res.status_code == status.HTTP_403_FORBIDDEN

            upload_res = api_client.post(
                '/api/capacity/master/upload-csv/',
                data={'csv_content': 'Lines,Part no.,Description,Output/Hr,Line Efficiency\nLine-1,7.06496.03.0,Panther,150,85'},
                format='json',
                HTTP_X_MPS_ROLE=readonly_role,
            )
            assert upload_res.status_code == status.HTTP_403_FORBIDDEN

    def test_csv_upload_readback_export_and_template(self, api_client):
        # Existing FG with blank line should pick up normalized line from CSV
        BOMFGHeader.objects.create(
            fg_code='7.06496.03.0',
            fg_description='Panther VP',
            mini_factory='Pumps_Division',
            line='',
        )

        csv_body = (
            "Lines,Part no.,Description,Output/Hr,Line Efficiency\n"
            "Line-1,7.06496.03.0,Panther VP,125,85\n"
            "Line-2,7.09629.01.0,FAM-B VOP,100,\n"
            "A-PMP1,7.11861.21.0,3D 15,90,90%\n"
            "Line-3,300100,Invalid Component Code,50,80\n"
        )
        uploaded_file = SimpleUploadedFile(
            'capacity.csv',
            csv_body.encode('utf-8'),
            content_type='text/csv',
        )

        upload_res = api_client.post(
            '/api/capacity/master/upload-csv/',
            data={'file': uploaded_file},
            format='multipart',
            HTTP_X_MPS_ROLE='production',
        )
        assert upload_res.status_code == status.HTTP_201_CREATED, upload_res.data
        upload_data = upload_res.json()
        assert upload_data['total_rows'] == 4
        assert upload_data['imported_rows'] == 3
        assert upload_data['error_rows'] == 1
        assert UploadBatch.objects.filter(id=upload_data['batch_id'], upload_type='LINE_CAPACITY').exists()

        # Read back via API
        list_res = api_client.get('/api/capacity/master/?paginate=false')
        assert list_res.status_code == status.HTTP_200_OK
        rows_by_fg = {row['fg_code']: row for row in list_res.json()}

        assert set(rows_by_fg.keys()) == {'7.06496.03.0', '7.09629.01.0', '7.11861.21.0'}

        # 7.06496.03.0 kept Pumps_Division mini_factory & updated line to Line-1
        assert rows_by_fg['7.06496.03.0']['mini_factory'] == 'Pumps_Division'
        assert rows_by_fg['7.06496.03.0']['line'] == 'Line-1'
        assert float(rows_by_fg['7.06496.03.0']['efficiency']) == 85.0

        # 7.09629.01.0 had blank efficiency -> null with 80% fallback
        assert rows_by_fg['7.09629.01.0']['line'] == 'Line-2'
        assert rows_by_fg['7.09629.01.0']['efficiency'] is None
        assert float(rows_by_fg['7.09629.01.0']['effective_efficiency']) == 80.0
        assert float(rows_by_fg['7.09629.01.0']['effective_output_per_hr']) == 80.0

        # 7.11861.21.0 normalized A-PMP1 -> Line-1 and parsed 90%
        assert rows_by_fg['7.11861.21.0']['line'] == 'Line-1'
        assert float(rows_by_fg['7.11861.21.0']['efficiency']) == 90.0

        # Export CSV check
        export_res = api_client.get('/api/capacity/master/export-csv/')
        assert export_res.status_code == status.HTTP_200_OK
        export_text = b''.join(export_res.streaming_content).decode('utf-8')
        parsed_export = list(csv.reader(io.StringIO(export_text)))
        assert parsed_export[0] == ['MF', 'Lines', 'Part no.', 'Description', 'Output/Hr', 'Line Efficiency']
        assert len(parsed_export) == 4  # header + 3 rows

        # Template download check
        tpl_res = api_client.get('/api/capacity/master/template/')
        assert tpl_res.status_code == status.HTTP_200_OK
        tpl_text = b''.join(tpl_res.streaming_content).decode('utf-8')
        parsed_tpl = list(csv.reader(io.StringIO(tpl_text)))
        assert parsed_tpl[0] == ['MF', 'Lines', 'Part no.', 'Description', 'Output/Hr', 'Line Efficiency']
        assert len(parsed_tpl) >= 2

    def test_excel_xlsx_upload_with_mf_column_and_factory_filter(self, api_client):
        import openpyxl

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.append(['MF', 'Lines', 'Part no.', 'Description', 'Output/Hr', 'Line Efficiency'])
        ws.append(['MF-1', 'Line-1', '7.06496.03.0', 'Panther VP', 120, 85])
        ws.append(['MF-2', 'Line-2', '7.09629.01.0', 'FAM-B VOP', 95, None])
        ws.append(['Pumps_Division', 'A-OIL2', '7.08437.01.0', 'OP BR10', 80, 90])

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)

        xlsx_file = SimpleUploadedFile(
            'capacity_with_mf.xlsx',
            buf.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )

        upload_res = api_client.post(
            '/api/capacity/master/upload-csv/',
            data={'file': xlsx_file},
            format='multipart',
            HTTP_X_MPS_ROLE='production',
        )
        assert upload_res.status_code == status.HTTP_201_CREATED, upload_res.data
        assert upload_res.json()['imported_rows'] == 3
        assert upload_res.json()['error_rows'] == 0

        mf1_res = api_client.get('/api/capacity/master/?paginate=false&mini_factory=mf-1')
        assert mf1_res.status_code == status.HTTP_200_OK
        assert [r['fg_code'] for r in mf1_res.json()] == ['7.06496.03.0']
        assert mf1_res.json()[0]['mini_factory'] == 'MF-1'

        pumps_res = api_client.get('/api/capacity/master/?paginate=false&mini_factory=Pumps%20Division')
        assert pumps_res.status_code == status.HTTP_200_OK
        assert [r['fg_code'] for r in pumps_res.json()] == ['7.08437.01.0']
        assert pumps_res.json()[0]['line'] == 'Line-3'


@pytest.mark.django_db
class TestLineCapacityConfigAndAudit:
    """
    Phase 2 — LineCapacityConfig defaults (0.8, 7.5h, 3 shifts),
    per-line per-week Sunday toggles, RBAC 403 for non-production roles,
    and audit logging in DeliveryScheduleChangeLog.
    """

    def _create_weeks(self):
        w1 = WeekDefinition.objects.create(
            week_code='w-2026-12-01',
            month='2026-12',
            week_no=1,
            week_label='Week 1',
            start_date=datetime.date(2026, 12, 1),
            end_date=datetime.date(2026, 12, 7),
            days_count=7,
            working_days=6,
        )
        w2 = WeekDefinition.objects.create(
            week_code='w-2026-12-02',
            month='2026-12',
            week_no=2,
            week_label='Week 2',
            start_date=datetime.date(2026, 12, 8),
            end_date=datetime.date(2026, 12, 14),
            days_count=7,
            working_days=6,
        )
        return w1, w2

    def test_config_defaults_and_per_week_sunday_toggles(self, api_client):
        w1, w2 = self._create_weeks()
        BOMFGHeader.objects.create(fg_code='7.06496.03.0', fg_description='Panther VP', line='Line-1')
        BOMFGHeader.objects.create(fg_code='7.09629.01.0', fg_description='FAM-B', line='Line-2')

        # 1. Read defaults
        res = api_client.get(f'/api/capacity/config/?week_code={w1.week_code}')
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert float(data['default_efficiency']) == 0.8
        assert float(data['hours_per_shift']) == 7.5
        assert data['shifts_per_day'] == 3
        assert float(data['hours_per_day']) == 22.5
        assert data['sunday_toggles'] == {'Line-1': False, 'Line-2': False}

        # 2. Update config + toggle Sunday ON for Line-1 in Week 1 as Production
        upd_res = api_client.put(
            '/api/capacity/config/',
            data={
                'default_efficiency': 0.85,
                'hours_per_shift': 8.0,
                'shifts_per_day': 2,
                'week_code': w1.week_code,
                'sunday_toggles': {'Line-1': True, 'Line-2': False},
                'reason': 'Adding Sunday shift for Line-1 backlog recovery',
            },
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert upd_res.status_code == status.HTTP_200_OK, upd_res.data
        upd_data = upd_res.json()
        assert float(upd_data['default_efficiency']) == 0.85
        assert float(upd_data['hours_per_shift']) == 8.0
        assert upd_data['shifts_per_day'] == 2
        assert float(upd_data['hours_per_day']) == 16.0
        assert upd_data['sunday_toggles'] == {'Line-1': True, 'Line-2': False}

        # 3. Week 2 still defaults to False (per-week scope confirmed in Phase 0)
        w2_res = api_client.get(f'/api/capacity/config/?week_code={w2.week_code}')
        assert w2_res.status_code == status.HTTP_200_OK
        assert w2_res.json()['sunday_toggles'] == {'Line-1': False, 'Line-2': False}

        # 4. Single-line Sunday toggle endpoint
        tog_res = api_client.post(
            '/api/capacity/config/sunday-toggle/',
            data={'line': 'Line-2', 'week_code': w2.week_code, 'sunday_enabled': True},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert tog_res.status_code == status.HTTP_200_OK
        assert tog_res.json()['sunday_enabled'] is True

        # 5. Verify audit log entries exist in DB and via change-logs API
        logs = DeliveryScheduleChangeLog.objects.filter(po_number='CAPACITY_CONFIG')
        assert logs.count() >= 4  # eff, hours, shifts, Line-1 w1, Line-2 w2

        audit_res = api_client.get('/api/vendor-delivery-schedules/change-logs/?po_number=CAPACITY_CONFIG')
        assert audit_res.status_code == status.HTTP_200_OK
        fields_logged = {item['field_changed'] for item in audit_res.json()['results']}
        assert 'Default Efficiency' in fields_logged
        assert 'Hours Per Shift' in fields_logged
        assert 'Shifts Per Day' in fields_logged
        assert f'Sunday Running ({w1.week_code} | Line-1)' in fields_logged
        assert f'Sunday Running ({w2.week_code} | Line-2)' in fields_logged

    def test_supply_planner_and_other_roles_get_403_on_config_write(self, api_client):
        w1, _ = self._create_weeks()
        BOMFGHeader.objects.create(fg_code='7.06496.03.0', fg_description='Panther VP', line='Line-1')

        # All 4 roles can read
        for role in ('demand_planner', 'supply_planner', 'production', 'management'):
            res = api_client.get(f'/api/capacity/config/?week_code={w1.week_code}', HTTP_X_MPS_ROLE=role)
            assert res.status_code == status.HTTP_200_OK

        # Non-production roles get 403 on write (and write nothing to audit log)
        initial_log_count = DeliveryScheduleChangeLog.objects.count()
        for readonly_role in ('supply_planner', 'demand_planner', 'management', 'admin'):
            res_put = api_client.put(
                '/api/capacity/config/',
                data={'hours_per_shift': 8.0},
                format='json',
                HTTP_X_MPS_ROLE=readonly_role,
            )
            assert res_put.status_code == status.HTTP_403_FORBIDDEN

            res_tog = api_client.post(
                '/api/capacity/config/sunday-toggle/',
                data={'line': 'Line-1', 'week_code': w1.week_code, 'sunday_enabled': True},
                format='json',
                HTTP_X_MPS_ROLE=readonly_role,
            )
            assert res_tog.status_code == status.HTTP_403_FORBIDDEN

        assert DeliveryScheduleChangeLog.objects.count() == initial_log_count


@pytest.mark.django_db
class TestLineCapacityHardeningAndRealCSV:
    """
    Phase 8 — Empty states, parts without an FG header, undefined weeks,
    and full real-CSV run across all four MPS roles.
    """

    def test_empty_states_parts_without_header_and_undefined_weeks(self, api_client):
        # 1. Empty state when no capacity master or weeks exist yet
        empty_list = api_client.get('/api/capacity/master/?paginate=false', HTTP_X_MPS_ROLE='demand_planner')
        assert empty_list.status_code == status.HTTP_200_OK
        assert empty_list.json() == []

        empty_cfg = api_client.get('/api/capacity/config/?week_code=w-2099-01-01', HTTP_X_MPS_ROLE='supply_planner')
        assert empty_cfg.status_code == status.HTTP_200_OK
        assert empty_cfg.json()['known_lines'] == []
        assert empty_cfg.json()['sunday_toggles'] == {}
        assert float(empty_cfg.json()['default_efficiency']) == 0.8

        # 2. Manual create for a part without an FG header fails with clear message
        missing_hdr_res = api_client.post(
            '/api/capacity/master/',
            data={'fg_code': '7.99999.00.0', 'max_output_per_hr': 90},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert missing_hdr_res.status_code == status.HTTP_400_BAD_REQUEST
        assert 'BOMFGHeader' in str(missing_hdr_res.json())

        # 3. CSV upload with parts lacking an FG header auto-registers them
        csv_no_hdr = (
            "Lines,Part no.,Description,Output/Hr,Line Efficiency\n"
            "A-OIL2,7.99999.00.0,Orphan Assembly Part,110,\n"
        )
        upload_res = api_client.post(
            '/api/capacity/master/upload-csv/',
            data={'csv_content': csv_no_hdr},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert upload_res.status_code == status.HTTP_201_CREATED, upload_res.data
        payload = upload_res.json()
        assert payload['imported_rows'] == 1
        assert payload['auto_created_fg_headers'] == ['7.99999.00.0']
        assert payload['results'][0]['line'] == 'Line-3'

        # 4. Toggling Sunday on an undefined week returns 400 with WeekDefinition guidance
        undef_wk_toggle = api_client.post(
            '/api/capacity/config/sunday-toggle/',
            data={'line': 'Line-3', 'week_code': 'w-2099-01-01', 'sunday_enabled': True},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert undef_wk_toggle.status_code == status.HTTP_400_BAD_REQUEST
        assert 'WeekDefinition' in undef_wk_toggle.json().get('error', '')

    def test_real_csv_data_and_all_four_mps_roles(self, api_client):
        # Create defined weeks for a real production month
        w1 = WeekDefinition.objects.create(
            week_code='w-2026-08-01',
            month='2026-08',
            week_no=1,
            week_label='Week 1',
            start_date=datetime.date(2026, 8, 3),
            end_date=datetime.date(2026, 8, 9),
            days_count=7,
            working_days=6,
        )
        WeekDefinition.objects.create(
            week_code='w-2026-08-02',
            month='2026-08',
            week_no=2,
            week_label='Week 2',
            start_date=datetime.date(2026, 8, 10),
            end_date=datetime.date(2026, 8, 16),
            days_count=7,
            working_days=6,
        )

        # Pre-seed FG headers for a subset (leaving others without FG header to test auto-registration)
        BOMFGHeader.objects.create(
            fg_code='7.06496.03.0',
            fg_description='Panther Vaccum Pump',
            mini_factory='Pumps_Division',
            line='A-PMP1',
        )
        BOMFGHeader.objects.create(
            fg_code='7.09629.01.0',
            fg_description='FAM-B VOP',
            mini_factory='Pumps_Division',
            line='A-PMP2',
        )

        # Real FG part numbers from updatedfiles/03_Monthly_Plan.csv
        real_csv = (
            "Lines,Part no.,Description,Output/Hr,Line Efficiency\n"
            "A-PMP1,7.06496.03.0,Panther Vaccum Pump,120,85\n"
            "A-PMP2,7.09629.01.0,FAM-B VOP,95,\n"
            "A-PMP1,7.11861.21.0,3D 15,130,90\n"
            "Line-2,7.12148.00.0,4D 15,115,82\n"
            "A-OIL2,7.08437.01.0,OP BR10,80,\n"
            "Line-4,7.09763.01.0,TGDI VOP 1.5PV Tata,105,88\n"
            "Line-4,7.06806.04.0,Mahindra G12,90,80\n"
            "Line-5,7.05601.05.0,VOP Mahindra B100,60,78\n"
            "Line-5,7.14735.00.0,U171,55,\n"
            "Line-5,7.13494.01.0,Mahindra C15,50,80\n"
        )
        csv_file = SimpleUploadedFile('real_line_capacity.csv', real_csv.encode('utf-8'), content_type='text/csv')

        # Production role uploads the real CSV
        up_res = api_client.post(
            '/api/capacity/master/upload-csv/',
            data={'file': csv_file},
            format='multipart',
            HTTP_X_MPS_ROLE='production',
        )
        assert up_res.status_code == status.HTTP_201_CREATED, up_res.data
        assert up_res.json()['imported_rows'] == 10
        assert up_res.json()['error_rows'] == 0
        assert len(up_res.json()['auto_created_fg_headers']) == 8

        # Production role edits a rate & toggles Sunday ON for Week 1
        patch_res = api_client.patch(
            '/api/capacity/master/7.11861.21.0/',
            data={'efficiency': 92},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert patch_res.status_code == status.HTTP_200_OK
        assert float(patch_res.json()['effective_output_per_hr']) == 119.6

        tog_res = api_client.post(
            '/api/capacity/config/sunday-toggle/',
            data={'line': 'Line-1', 'week_code': w1.week_code, 'sunday_enabled': True},
            format='json',
            HTTP_X_MPS_ROLE='production',
        )
        assert tog_res.status_code == status.HTTP_200_OK
        assert tog_res.json()['sunday_enabled'] is True

        # Verify all 4 MPS roles on read & write RBAC boundaries
        for role in ('demand_planner', 'supply_planner', 'production', 'management'):
            list_res = api_client.get('/api/capacity/master/?paginate=false', HTTP_X_MPS_ROLE=role)
            assert list_res.status_code == status.HTTP_200_OK
            assert len(list_res.json()) == 10

            cfg_res = api_client.get(f'/api/capacity/config/?week_code={w1.week_code}', HTTP_X_MPS_ROLE=role)
            assert cfg_res.status_code == status.HTTP_200_OK
            assert cfg_res.json()['sunday_toggles']['Line-1'] is True

            exp_res = api_client.get('/api/capacity/master/export-csv/', HTTP_X_MPS_ROLE=role)
            assert exp_res.status_code == status.HTTP_200_OK

            if role != 'production':
                assert api_client.post(
                    '/api/capacity/master/',
                    data={'fg_code': '7.06496.03.0', 'max_output_per_hr': 100},
                    format='json',
                    HTTP_X_MPS_ROLE=role,
                ).status_code == status.HTTP_403_FORBIDDEN
                assert api_client.patch(
                    '/api/capacity/master/7.06496.03.0/',
                    data={'max_output_per_hr': 150},
                    format='json',
                    HTTP_X_MPS_ROLE=role,
                ).status_code == status.HTTP_403_FORBIDDEN
                assert api_client.delete(
                    '/api/capacity/master/7.06496.03.0/',
                    HTTP_X_MPS_ROLE=role,
                ).status_code == status.HTTP_403_FORBIDDEN
                assert api_client.post(
                    '/api/capacity/master/upload-csv/',
                    data={'csv_content': real_csv},
                    format='json',
                    HTTP_X_MPS_ROLE=role,
                ).status_code == status.HTTP_403_FORBIDDEN
                assert api_client.put(
                    '/api/capacity/config/',
                    data={'hours_per_shift': 8.0},
                    format='json',
                    HTTP_X_MPS_ROLE=role,
                ).status_code == status.HTTP_403_FORBIDDEN
                assert api_client.post(
                    '/api/capacity/config/sunday-toggle/',
                    data={'line': 'Line-2', 'week_code': w1.week_code, 'sunday_enabled': True},
                    format='json',
                    HTTP_X_MPS_ROLE=role,
                ).status_code == status.HTTP_403_FORBIDDEN

        # Audit trail captured both master & Sunday config changes
        assert DeliveryScheduleChangeLog.objects.filter(po_number='LINE_CAPACITY_MASTER').exists()
        assert DeliveryScheduleChangeLog.objects.filter(po_number='CAPACITY_CONFIG').exists()


