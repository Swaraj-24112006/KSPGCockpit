from django.db import migrations, models


def migrate_common_roles_to_four(apps, schema_editor):
    NcmRoleAssignment = apps.get_model("common", "NcmRoleAssignment")
    role_map = {
        "plant_manager": "ncm_coordinator",
        "line_operator": "scanner",
        "mfg_engineer": "cft_member",
        "design_engineer": "cft_member",
        "qa_lead": "qa",
    }
    for row in NcmRoleAssignment.objects.all():
        new_role = role_map.get(row.ncm_role)
        if new_role and new_role != row.ncm_role:
            row.ncm_role = new_role
            row.save(update_fields=["ncm_role"])


class Migration(migrations.Migration):

    dependencies = [
        ("common", "0001_initial"),
    ]

    operations = [
        migrations.AlterField(
            model_name="ncmroleassignment",
            name="ncm_role",
            field=models.CharField(
                choices=[
                    ("ncm_coordinator", "NCM Coordinator"),
                    ("scanner", "Scanner"),
                    ("cft_member", "CFT Member"),
                    ("qa", "QA"),
                ],
                max_length=32,
            ),
        ),
        migrations.RunPython(migrate_common_roles_to_four, migrations.RunPython.noop),
    ]
