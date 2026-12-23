from django.db import migrations, models


def migrate_notification_roles_to_four(apps, schema_editor):
    NcmNotification = apps.get_model("alerts", "NcmNotification")
    role_map = {
        "plant_manager": "ncm_coordinator",
        "line_operator": "scanner",
        "mfg_engineer": "cft_member",
        "design_engineer": "cft_member",
        "qa_lead": "qa",
    }
    for old_role, new_role in role_map.items():
        NcmNotification.objects.filter(target_role=old_role).update(target_role=new_role)


class Migration(migrations.Migration):

    dependencies = [
        ("alerts", "0002_notificationread_remove_ncmnotification_is_read_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="ncmnotification",
            name="target_role",
            field=models.CharField(db_index=True, default="ncm_coordinator", max_length=32),
        ),
        migrations.RunPython(migrate_notification_roles_to_four, migrations.RunPython.noop),
    ]
