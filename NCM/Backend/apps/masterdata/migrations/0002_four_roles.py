from django.db import migrations, models


def migrate_threshold_roles_to_four(apps, schema_editor):
    CategoryAgeingThreshold = apps.get_model("masterdata", "CategoryAgeingThreshold")
    role_map = {
        "plant_manager": "ncm_coordinator",
        "line_operator": "scanner",
        "mfg_engineer": "cft_member",
        "design_engineer": "cft_member",
        "qa_lead": "qa",
    }
    for row in CategoryAgeingThreshold.objects.all():
        new_role = role_map.get(row.target_role)
        if new_role and new_role != row.target_role:
            row.target_role = new_role
            row.save(update_fields=["target_role"])


class Migration(migrations.Migration):

    dependencies = [
        ("masterdata", "0001_initial"),
    ]

    operations = [
        migrations.AlterField(
            model_name="categoryageingthreshold",
            name="target_role",
            field=models.CharField(
                choices=[
                    ("ncm_coordinator", "NCM Coordinator"),
                    ("scanner", "Scanner"),
                    ("cft_member", "CFT Member"),
                    ("qa", "QA"),
                    ("all", "All Roles"),
                ],
                default="qa",
                max_length=32,
            ),
        ),
        migrations.RunPython(migrate_threshold_roles_to_four, migrations.RunPython.noop),
    ]
