from django.core.management.base import BaseCommand

from five_s.services.photos import purge_orphan_photos


class Command(BaseCommand):
    help = 'Delete unattached photo uploads older than 24 hours from MinIO and DB.'

    def add_arguments(self, parser):
        parser.add_argument('--hours', type=int, default=24)
        parser.add_argument('--dry-run', action='store_true')

    def handle(self, *args, **options):
        count = purge_orphan_photos(
            older_than_hours=options['hours'],
            dry_run=options['dry_run'],
        )
        verb = 'Would purge' if options['dry_run'] else 'Purged'
        self.stdout.write(self.style.SUCCESS(f'{verb} {count} orphan photo(s).'))
