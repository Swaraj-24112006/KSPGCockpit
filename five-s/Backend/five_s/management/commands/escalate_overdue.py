from django.core.management.base import BaseCommand

from five_s.management.commands.generate_occurrences import parse_now_arg
from five_s.services.schedules import escalate_overdue


class Command(BaseCommand):
    help = 'Auto-escalate open tickets once both shift end and target time have passed.'

    def add_arguments(self, parser):
        parser.add_argument('--now', type=str, default=None)

    def handle(self, *args, **options):
        now_dt = parse_now_arg(options.get('now'))
        count = escalate_overdue(now=now_dt)
        self.stdout.write(self.style.SUCCESS(f'Escalated {count} overdue ticket(s).'))
