import csv
import io
import logging
import re
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, List, Optional

from django.db import transaction

from core.models import BOMFGHeader, LineCapacityMaster
from core.services.storage_service import StorageService
from core.services.upload_batch_service import UploadBatchService

logger = logging.getLogger(__name__)


LEGACY_LINE_MAP = {
    'A-PMP1': 'Line-1',
    'LINE A-PMP1': 'Line-1',
    'A-PMP2': 'Line-2',
    'LINE A-PMP2': 'Line-2',
    'A-OIL2': 'Line-3',
    'LINE A-OIL2': 'Line-3',
}


def normalize_line_name(raw_line: Optional[str]) -> str:
    """
    Normalize legacy line identifiers (e.g. A-PMP1 -> Line-1, A-PMP2 -> Line-2)
    while preserving modern Line-N or custom line names.
    """
    if not raw_line:
        return ''
    cleaned = raw_line.strip()
    if not cleaned:
        return ''
    mapped = LEGACY_LINE_MAP.get(cleaned.upper())
    return mapped if mapped else cleaned


def _normalize_header(raw_header: str) -> str:
    cleaned = raw_header.strip().lower()
    cleaned = cleaned.replace('*', '').replace('(', '').replace(')', '')
    cleaned = re.sub(r'[\s/\-\.]+', '_', cleaned)
    return cleaned.strip('_')


class LineCapacityService:
    EXPORT_HEADERS = ['MF', 'Lines', 'Part no.', 'Description', 'Output/Hr', 'Line Efficiency']

    @staticmethod
    def _cell_to_text(val: Any) -> str:
        if val is None:
            return ''
        if isinstance(val, bool):
            return str(val)
        if isinstance(val, float) and val.is_integer():
            return str(int(val))
        return ' '.join(str(val).strip().split())

    @classmethod
    def _parse_rows_from_input(cls, raw_bytes: bytes, raw_text: str, file_name: str) -> List[List[str]]:
        is_excel = file_name.lower().endswith(('.xlsx', '.xlsm')) or raw_bytes[:2] == b'PK'
        if is_excel:
            import openpyxl

            wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True, read_only=True)
            try:
                ws = wb.active
                parsed_rows: List[List[str]] = []
                for row_vals in ws.iter_rows(values_only=True):
                    cells = [cls._cell_to_text(c) for c in row_vals]
                    if any(cells):
                        parsed_rows.append(cells)
                return parsed_rows
            finally:
                wb.close()

        reader = csv.reader(io.StringIO(raw_text))
        return [r for r in reader if any(cell.strip() for cell in r)]

    @staticmethod
    def _read_raw_text(file_or_text: Any) -> tuple[bytes, str]:
        if isinstance(file_or_text, str):
            raw_bytes = file_or_text.encode('utf-8')
            return raw_bytes, file_or_text
        if hasattr(file_or_text, 'seek'):
            try:
                file_or_text.seek(0)
            except Exception:
                pass
        raw_bytes = file_or_text.read() if hasattr(file_or_text, 'read') else bytes(file_or_text)
        if isinstance(raw_bytes, str):
            return raw_bytes.encode('utf-8'), raw_bytes
        return raw_bytes, raw_bytes.decode('utf-8-sig', errors='replace')

    @classmethod
    def upload_csv(
        cls,
        file_or_text: Any,
        uploaded_by: str = 'system',
        file_name: Optional[str] = None,
    ) -> Dict[str, Any]:
        if not file_name:
            file_name = getattr(file_or_text, 'name', None) or 'line_capacity_upload.csv'

        raw_bytes, raw_text = cls._read_raw_text(file_or_text)

        try:
            minio_path = StorageService.upload_file(raw_bytes, f"line_capacity_uploads/{file_name}")
        except Exception:
            minio_path = f"fallback/{file_name}"

        batch = UploadBatchService.create_batch(
            upload_type='LINE_CAPACITY',
            user=uploaded_by,
            file_name=file_name,
            minio_path=minio_path,
            total_rows=0,
        )

        try:
            rows = cls._parse_rows_from_input(raw_bytes, raw_text, file_name)
        except Exception as exc:
            err_msg = f"Failed to parse uploaded file: {str(exc)}"
            UploadBatchService.fail(batch, err_msg)
            raise ValueError(err_msg)

        if not rows:
            err_msg = "CSV file contains no data."
            UploadBatchService.fail(batch, err_msg)
            raise ValueError(err_msg)

        header_map: Dict[str, int] = {}
        for idx, raw_h in enumerate(rows[0]):
            norm = _normalize_header(raw_h)
            if norm in ('lines', 'line', 'line_name', 'production_line'):
                header_map['line'] = idx
            elif norm in ('part_no', 'part_number', 'partno', 'fg_code', 'fgcode', 'fg', 'material'):
                header_map['fg_code'] = idx
            elif norm in ('description', 'fg_description', 'fgdescription', 'part_description', 'material_description'):
                header_map['description'] = idx
            elif norm in ('output_hr', 'max_output_per_hr', 'output_per_hr', 'output_per_hour', 'output', 'rate_per_hr'):
                header_map['max_output_per_hr'] = idx
            elif norm in ('line_efficiency', 'efficiency', 'efficiency_%', 'efficiency_pct', 'eff'):
                header_map['efficiency'] = idx
            elif norm in ('mf', 'm_f', 'mini_factory', 'minifactory', 'factory', 'division'):
                header_map['mini_factory'] = idx

        if 'fg_code' not in header_map or 'max_output_per_hr' not in header_map:
            err_msg = (
                "Missing required columns. Expected at least 'Part no.' (or 'fg_code') "
                "and 'Output/Hr' (or 'max_output_per_hr')."
            )
            UploadBatchService.fail(batch, err_msg)
            raise ValueError(err_msg)

        data_rows = rows[1:]
        batch.total_rows = len(data_rows)
        batch.save(update_fields=['total_rows'])

        imported_records: List[LineCapacityMaster] = []
        auto_created_fg_headers: List[str] = []
        errors: List[Dict[str, Any]] = []

        def _cell(row: List[str], key: str) -> str:
            col_idx = header_map.get(key)
            if col_idx is None or col_idx >= len(row):
                return ''
            return row[col_idx].strip()

        for row_num, row in enumerate(data_rows, start=2):
            fg_code = _cell(row, 'fg_code')
            raw_output = _cell(row, 'max_output_per_hr')
            raw_eff = _cell(row, 'efficiency')
            raw_line = _cell(row, 'line')
            description = _cell(row, 'description')
            mini_factory = ' '.join(_cell(row, 'mini_factory').split())

            if not fg_code:
                errors.append({'row_index': row_num, 'fg_code': '', 'reason': 'Part no. / fg_code is required.'})
                continue

            if not fg_code.startswith('7'):
                errors.append({
                    'row_index': row_num,
                    'fg_code': fg_code,
                    'reason': f"FG Code '{fg_code}' must start with '7'.",
                })
                continue

            try:
                clean_output = raw_output.replace(',', '').strip()
                max_output = Decimal(clean_output)
                if not max_output.is_finite() or max_output <= 0:
                    raise InvalidOperation
            except (InvalidOperation, ValueError):
                errors.append({
                    'row_index': row_num,
                    'fg_code': fg_code,
                    'reason': f"Invalid Output/Hr value '{raw_output}'. Must be a number greater than 0.",
                })
                continue

            efficiency_val: Optional[Decimal] = None
            if raw_eff and raw_eff.lower() not in ('null', 'none', '-', 'n/a'):
                try:
                    clean_eff = raw_eff.rstrip('%').replace(',', '').strip()
                    if clean_eff:
                        parsed_eff = Decimal(clean_eff)
                        if not parsed_eff.is_finite() or parsed_eff <= 0 or parsed_eff > 100:
                            errors.append({
                                'row_index': row_num,
                                'fg_code': fg_code,
                                'reason': f"Invalid Line Efficiency '{raw_eff}'. Must be between 0 (exclusive) and 100.",
                            })
                            continue
                        efficiency_val = parsed_eff.quantize(Decimal('0.01'))
                except (InvalidOperation, ValueError):
                    errors.append({
                        'row_index': row_num,
                        'fg_code': fg_code,
                        'reason': f"Invalid Line Efficiency value '{raw_eff}'.",
                    })
                    continue

            normalized_line = normalize_line_name(raw_line)

            try:
                with transaction.atomic():
                    fg_header, created = BOMFGHeader.objects.get_or_create(
                        fg_code=fg_code,
                        defaults={
                            'fg_description': description or f"Finished Good {fg_code}",
                            'line': normalized_line,
                            'mini_factory': mini_factory,
                            'uom': 'PC',
                            'active_bom_version': 'v1',
                            'is_active': True,
                        },
                    )
                    if created:
                        auto_created_fg_headers.append(fg_code)
                    if not created:
                        update_fields = []
                        if normalized_line and fg_header.line != normalized_line:
                            fg_header.line = normalized_line
                            update_fields.append('line')
                        if mini_factory and fg_header.mini_factory != mini_factory:
                            fg_header.mini_factory = mini_factory
                            update_fields.append('mini_factory')
                        if description and (
                            not fg_header.fg_description
                            or fg_header.fg_description.startswith(('Product ', 'Finished Good '))
                        ):
                            fg_header.fg_description = description
                            update_fields.append('fg_description')
                        if update_fields:
                            fg_header.save(update_fields=update_fields)

                    capacity_obj, _ = LineCapacityMaster.objects.update_or_create(
                        fg=fg_header,
                        defaults={
                            'max_output_per_hr': max_output.quantize(Decimal('0.01')),
                            'efficiency': efficiency_val,
                        },
                    )
                    imported_records.append(capacity_obj)
            except Exception as exc:
                errors.append({
                    'row_index': row_num,
                    'fg_code': fg_code,
                    'reason': f"Database error: {str(exc)}",
                })

        imported_count = len(imported_records)
        error_count = len(errors)

        if error_count == 0 and imported_count > 0:
            UploadBatchService.complete(batch, imported_count, 0, {})
        elif imported_count > 0:
            UploadBatchService.complete(batch, imported_count, error_count, {'errors': errors[:50]})
        else:
            UploadBatchService.fail(batch, f"All {error_count} rows failed validation.")

        from core.serializers import LineCapacityMasterSerializer

        serialized = LineCapacityMasterSerializer(imported_records, many=True).data
        return {
            'message': (
                f"Line capacity upload complete. Imported {imported_count} record(s)"
                + (
                    f" ({len(auto_created_fg_headers)} FG Header(s) auto-created)."
                    if auto_created_fg_headers
                    else "."
                )
            ),
            'batch_id': batch.id,
            'total_rows': len(data_rows),
            'imported_rows': imported_count,
            'error_rows': error_count,
            'auto_created_fg_headers': auto_created_fg_headers,
            'errors': errors,
            'results': serialized,
        }
