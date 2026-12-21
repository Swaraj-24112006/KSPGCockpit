"""Idempotently create a full-access Operation Head demo user."""
from __future__ import annotations

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from executive_mis.auth_service import ensure_mis_roles_and_permissions
from executive_mis.models import MisUserScope


class Command(BaseCommand):
    help = "Idempotently create or update the full-access Operation Head demo user."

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
            default="Demo Full Access (Operation Head)",
            help="Display full name for MisUserScope.",
        )

    def handle(self, *args, **options) -> None:
        User = get_user_model()
        username = str(options["username"]).strip().lower()
        password = str(options["password"])
        full_name = str(options["full_name"]).strip() or "Demo Full Access (Operation Head)"

        groups = ensure_mis_roles_and_permissions()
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
                    "role": "OPERATION_HEAD",
                    "assigned_mf": "ALL",
                    "assigned_shift": "ALL",
                },
            )

            for g_name in ("MIS_Admin", "MIS_Operation_Head"):
                if g_name in groups:
                    user.groups.add(groups[g_name])

        verb = "Created" if created else "Updated"
        self.stdout.write(
            self.style.SUCCESS(
                f"{verb} demo user '{username}' (role=OPERATION_HEAD, superuser=True, groups=MIS_Admin+MIS_Operation_Head)."
            )
        )
