import logging
import signal
import time
from django.core.management.base import BaseCommand
from django.db import connections

from apps.alerts.services import evaluate_sla_thresholds

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Run the NCM ageing SLA monitor (evaluates open NCRs against "
        "CategoryAgeingThreshold and emits deduped warning/critical alerts). "
        "Safe to run continuously as an NSSM Windows service."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--interval",
            type=int,
            default=60,
            help="Polling interval in seconds (default: 60).",
        )
        parser.add_argument(
            "--once",
            action="store_true",
            help="Run a single evaluation cycle and exit.",
        )

    def handle(self, *args, **options):
        interval = max(1, options["interval"])
        run_once = options["once"]
        running = True

        def _stop_handler(_signum, _frame):
            nonlocal running
            running = False

        for sig in (signal.SIGINT, signal.SIGTERM):
            try:
                signal.signal(sig, _stop_handler)
            except (ValueError, OSError):
                pass

        while True:
            try:
                summary = evaluate_sla_thresholds()
                logger.info("SLA monitor cycle complete: %s", summary)
                if run_once:
                    self.stdout.write(
                        self.style.SUCCESS(f"SLA monitor cycle complete: {summary}")
                    )
                    return
            except Exception:
                logger.exception("Unhandled error during SLA monitor cycle; continuing.")
                connections.close_all()
                if run_once:
                    raise

            if not running:
                return

            # Sleep in 1s increments so SIGTERM/SIGINT exits promptly
            for _ in range(interval):
                if not running:
                    return
                time.sleep(1)
