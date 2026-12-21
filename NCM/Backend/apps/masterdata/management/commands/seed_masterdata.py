from django.core.management.base import BaseCommand

from apps.masterdata.services import seed_default_masterdata


class Command(BaseCommand):
    help = (
        "Seed default NCM masterdata (plant-1, 6 minifactories MF-01..MF-06, "
        "5 product category thresholds, 7 quarantine locations, 10 materials)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Overwrite existing seeded records back to mockData.ts defaults.",
        )

    def handle(self, *args, **options):
        counts = seed_default_masterdata(reset=options["reset"])
        self.stdout.write(
            self.style.SUCCESS(
                f"Masterdata seed complete: created={counts['created']}, "
                f"updated={counts['updated']}, skipped={counts['skipped']}."
            )
        )
