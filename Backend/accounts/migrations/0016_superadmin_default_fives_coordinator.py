from django.db import migrations
from django.db.models import Q


def assign_default_fives_coordinator_to_superadmins(apps, schema_editor):
    CustomUser = apps.get_model('accounts', 'CustomUser')
    UserModuleRole = apps.get_model('accounts', 'UserModuleRole')

    superadmins = CustomUser.objects.filter(
        Q(is_superuser=True) | Q(role__name='superadmin')
    ).order_by('id')

    for user in superadmins:
        UserModuleRole.objects.update_or_create(
            user=user,
            module_code='fives',
            defaults={
                'role_name': 'coordinator',
                'mini_factory': 'ALL',
                'mini_factories': ['ALL'],
                'shift': 'ALL',
                'shifts': ['ALL'],
            },
        )


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0015_fives_six_roles'),
    ]

    operations = [
        migrations.RunPython(
            assign_default_fives_coordinator_to_superadmins,
            migrations.RunPython.noop,
        ),
    ]
