from django.db import migrations, models


def migrate_fives_roles_to_six(apps, schema_editor):
    UserModuleRole = apps.get_model('accounts', 'UserModuleRole')
    role_map = {
        'admin': 'coordinator',
        'committee': 'shift_supervisor',
        'initiator': 'auditor',
    }
    for row in UserModuleRole.objects.filter(module_code='fives'):
        new_role = role_map.get(row.role_name, row.role_name)
        changed = []
        if new_role != row.role_name:
            row.role_name = new_role
            changed.append('role_name')
        if new_role in ('coordinator', 'plant_head'):
            if row.mini_factory != 'ALL':
                row.mini_factory = 'ALL'
                changed.append('mini_factory')
            if row.mini_factories != ['ALL']:
                row.mini_factories = ['ALL']
                changed.append('mini_factories')
            if row.shift != 'ALL':
                row.shift = 'ALL'
                changed.append('shift')
            if row.shifts != ['ALL']:
                row.shifts = ['ALL']
                changed.append('shifts')
        elif new_role == 'mf_manager':
            if row.shift != 'ALL':
                row.shift = 'ALL'
                changed.append('shift')
            if row.shifts != ['ALL']:
                row.shifts = ['ALL']
                changed.append('shifts')
        if changed:
            row.save(update_fields=changed)


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0014_usermodulerole_multi_mf_shift'),
    ]

    operations = [
        migrations.AlterField(
            model_name='usermodulerole',
            name='role_name',
            field=models.CharField(
                choices=[
                    ('initiator', 'Initiator / Operator'),
                    ('action_owner', 'Red Flag Action Owner'),
                    ('quality_reviewer', 'Red Flag Quality Reviewer'),
                    ('committee', 'Committee Member / Reviewer'),
                    ('coordinator', 'Module Coordinator / Lead'),
                    ('admin', 'Module Administrator'),
                    ('demand_planner', 'Demand Planner'),
                    ('supply_planner', 'Supply / Buyer'),
                    ('production', 'Production & Shop Floor'),
                    ('management', 'Plant Management'),
                    ('operator', 'Operator / Dashboard Viewer'),
                    ('team_leader', 'Team Leader (Shift Entry)'),
                    ('shift_supervisor', 'Shift Supervisor'),
                    ('production_coordinator', 'Production Coordinator'),
                    ('mf_manager', 'Mini-Factory Manager'),
                    ('production_planner', 'Production Planner'),
                    ('plant_head', 'Plant Head'),
                    ('operation_head', 'Operation Head'),
                    ('data_admin', 'Data Admin'),
                    ('medical_officer', 'Medical Officer (OHC)'),
                    ('ncm_coordinator', 'NCM Coordinator'),
                    ('scanner', 'Scanner'),
                    ('cft_member', 'CFT Member'),
                    ('qa', 'QA'),
                    ('auditor', '5S Auditor'),
                    ('none', 'No Access Required'),
                ],
                default='initiator',
                max_length=50,
            ),
        ),
        migrations.RunPython(migrate_fives_roles_to_six, migrations.RunPython.noop),
    ]
