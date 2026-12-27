from django.core.management.base import BaseCommand

from five_s.management.commands.generate_occurrences import parse_now_arg
from five_s.services.schedules import mark_overdue


class Command(BaseCommand):
    help = 'Refresh non-completed schedule occurrence statuses (UPCOMING/DUE_TODAY/OVERDUE).'

    def add_arguments(self, parser):
        parser.add_argument('--now', type=str, default=None)

    def handle(self, *args, **options):
        now_dt = parse_now_arg(options.get('now'))
        count = mark_overdue(now=now_dt)
        self.stdout.write(self.style.SUCCESS(f'Updated {count} schedule occurrence(s).'))
