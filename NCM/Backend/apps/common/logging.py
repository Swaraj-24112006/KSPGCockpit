from datetime import datetime, timezone
import json
import logging


class JsonLogFormatter(logging.Formatter):
    """Structured JSON line log formatter for NSSM/Waitress stdout & stderr."""

    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "timestamp": datetime.fromtimestamp(
                record.created, tz=timezone.utc
            ).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
        }
        for attr in ("user_id", "plant_id", "path", "method", "status_code"):
            val = getattr(record, attr, None)
            if val is not None:
                payload[attr] = val
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, ensure_ascii=False)
