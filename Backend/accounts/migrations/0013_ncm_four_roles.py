from django.db import migrations, models


def migrate_ncm_roles_to_four(apps, schema_editor):
    UserModuleRole = apps.get_model('accounts', 'UserModuleRole')
    role_map = {
        'plant_manager': 'ncm_coordinator',
        'line_operator': 'scanner',
        'mfg_engineer': 'cft_member',
        'design_engineer': 'cft_member',
        'qa_lead': 'qa',
    }
    for row in UserModuleRole.objects.filter(module_code='ncm'):
        new_role = role_map.get(row.role_name)
        if new_role and new_role != row.role_name:
            row.role_name = new_role
            row.save(update_fields=['role_name'])


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0012_usermodulerole_shift_alter_usermodulerole_role_name'),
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
                    ('none', 'No Access Required'),
                ],
                default='initiator',
                max_length=50,
            ),
        ),
        migrations.RunPython(migrate_ncm_roles_to_four, migrations.RunPython.noop),
    ]
