"""Idempotently create a full-access Data Admin demo user."""
from __future__ import annotations

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from executive_mis.auth_service import ROLE_TO_GROUP_SUFFIX, ensure_mis_roles_and_permissions
from executive_mis.constants import ALLOWED_ROLES
from executive_mis.models import MisUserScope


class Command(BaseCommand):
    help = "Idempotently create or update the full-access Data Admin demo user."

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            "--username",
            type=str,
            default="demo",
            help="Username for the demo account (default: demo).",
        )
        parser.add_argument(
            "--password",
            type=str,
            default="demo1234",
            help="Password for the demo account (default: demo1234).",
        )
        parser.add_argument(
            "--full-name",
            type=str,
            default="Demo Full Access (Data Admin)",
            help="Display full name for MisUserScope.",
        )
        parser.add_argument(
            "--role",
            type=str,
            default="DATA_ADMIN",
            help="Plant role for the demo user (default: DATA_ADMIN).",
        )

    def handle(self, *args, **options) -> None:
        User = get_user_model()
        username = str(options["username"]).strip().lower()
        password = str(options["password"])
        full_name = str(options["full_name"]).strip() or "Demo Full Access (Data Admin)"
        role = str(options["role"] or "DATA_ADMIN").strip().upper()
        if role not in ALLOWED_ROLES:
            role = "DATA_ADMIN"

        groups = ensure_mis_roles_and_permissions()
        role_group_name = f"MIS_{ROLE_TO_GROUP_SUFFIX.get(role, 'Data_Admin')}"
        with transaction.atomic():
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "is_superuser": True,
                    "is_staff": True,
                    "is_active": True,
                },
            )
            user.is_superuser = True
            user.is_staff = True
            user.is_active = True
            user.set_password(password)
            user.save()

            MisUserScope.objects.update_or_create(
                user=user,
                defaults={
                    "full_name": full_name,
                    "role": role,
                    "assigned_mf": "ALL",
                    "assigned_shift": "ALL",
                },
            )

            for g_name in ("MIS_Admin", role_group_name):
                if g_name in groups:
                    user.groups.add(groups[g_name])

        verb = "Created" if created else "Updated"
        self.stdout.write(
            self.style.SUCCESS(
                f"{verb} demo user '{username}' (role={role}, superuser=True, groups=MIS_Admin+{role_group_name})."
            )
        )
