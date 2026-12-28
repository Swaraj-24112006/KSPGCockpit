"""Signal handlers ensuring SuperAdmin accounts keep default 5S Coordinator access."""

from django.db.models.signals import post_save
from django.dispatch import receiver

from .five_s_sync import ensure_superadmin_five_s_coordinator, schedule_five_s_user_sync
from .models import CustomUser


@receiver(post_save, sender=CustomUser)
def sync_superadmin_default_fives_role(sender, instance: CustomUser, **kwargs):
    """Ensure every SuperAdmin user receives default 5S Coordinator (ALL/ALL) access."""
    is_super = bool(
        getattr(instance, 'is_superuser', False)
        or (getattr(instance, 'role', None) and instance.role.name == 'superadmin')
    )
    if not is_super:
        return

    changed = ensure_superadmin_five_s_coordinator(instance)
    if hasattr(instance, '_prefetched_objects_cache'):
        instance._prefetched_objects_cache.clear()
    if changed and instance.is_active and getattr(instance, 'is_active_employee', True):
        schedule_five_s_user_sync(instance)
