from datetime import datetime

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from five_s.services.schedules import generate_occurrences


def parse_now_arg(raw_now: str | None) -> datetime | None:
    if not raw_now:
        return None
    try:
        dt = datetime.fromisoformat(raw_now)
    except ValueError as exc:
        raise CommandError(f'Invalid --now ISO timestamp "{raw_now}".') from exc
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.utc)
    return dt


class Command(BaseCommand):
    help = 'Generate schedule occurrences for the next 14 days (idempotent).'

    def add_arguments(self, parser):
        parser.add_argument('--now', type=str, default=None)
        parser.add_argument('--days', type=int, default=14)

    def handle(self, *args, **options):
        now_dt = parse_now_arg(options.get('now'))
        count = generate_occurrences(now=now_dt, days=options['days'])
        self.stdout.write(self.style.SUCCESS(f'Generated {count} schedule occurrence(s).'))
