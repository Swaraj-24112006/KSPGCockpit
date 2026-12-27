from django.core.management.base import BaseCommand

from five_s.management.commands.generate_occurrences import parse_now_arg
from five_s.services.photos import purge_orphan_photos
from five_s.services.schedules import escalate_overdue, generate_occurrences, mark_overdue


class Command(BaseCommand):
    help = 'Run periodic 5S maintenance jobs: generate occurrences, mark overdue, escalate overdue tickets, and optionally purge orphan photos.'

    def add_arguments(self, parser):
        parser.add_argument('--now', type=str, default=None)
        parser.add_argument('--days', type=int, default=14)
        parser.add_argument('--with-purge', action='store_true')
        parser.add_argument('--purge-hours', type=int, default=24)

    def handle(self, *args, **options):
        now_dt = parse_now_arg(options.get('now'))
        gen_count = generate_occurrences(now=now_dt, days=options['days'])
        mark_count = mark_overdue(now=now_dt)
        esc_count = escalate_overdue(now=now_dt)
        purge_count = 0
        if options.get('with_purge'):
            purge_count = purge_orphan_photos(older_than_hours=options['purge_hours'])

        self.stdout.write(
            self.style.SUCCESS(
                f'5S maintenance complete: occurrences_generated={gen_count}, '
                f'occurrences_updated={mark_count}, tickets_escalated={esc_count}, '
                f'orphans_purged={purge_count}.'
            )
        )
