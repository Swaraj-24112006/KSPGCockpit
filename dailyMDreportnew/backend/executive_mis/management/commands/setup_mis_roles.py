"""Idempotently create executive_mis permissions and MIS_* Django Groups.

Preserves all non-MIS permissions on existing groups for safe Django monolith integration.
"""
from __future__ import annotations

from django.core.management.base import BaseCommand

from executive_mis.auth_service import ensure_mis_roles_and_permissions


class Command(BaseCommand):
    help = "Idempotently create executive_mis permissions and MIS_* Django Groups."

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            "--prefix",
            type=str,
            default="MIS_",
            help="Group name prefix (default: MIS_).",
        )

    def handle(self, *args, **options) -> None:
        prefix = str(options.get("prefix") or "MIS_")
        groups = ensure_mis_roles_and_permissions(prefix=prefix)
        self.stdout.write(
            self.style.SUCCESS(
                f"Configured {len(groups)} executive_mis group(s) with prefix '{prefix}'."
            )
        )
        for name in sorted(groups.keys()):
            g = groups[name]
            cnt = g.permissions.filter(content_type__app_label="executive_mis").count()
            self.stdout.write(f"  - {name}: {cnt} MIS permission(s)")
