"""Idempotent seed data definitions and CSV assignment loader for five_s."""

import csv
from pathlib import Path

from django.db import transaction

from five_s.constants import (
    FIVE_S_ROLES,
    SCOPE_ALL,
    SHIFT_CODES,
    normalize_factory_code,
)
from five_s.models.master import (
    PILLAR_SET_IN_ORDER,
    PILLAR_SHINE,
    PILLAR_SORT,
    PILLAR_STANDARDIZE,
    PILLAR_SUSTAIN,
    ChecklistOption,
    ChecklistQuestion,
    ShiftAssignment,
    SubLine,
    Zone,
)

ZONES_SEED = [
    {
        'code': 'MF1',
        'short_name': 'MF1',
        'name': 'MF1 - Pumps',
        'lines_summary': 'Lines 1 to 4, Block Stock, Test & Yard',
        'is_esd_zone': False,
        'golden_standard_photo': '/src/assets/images/golden_mf1_pumps_1797352880260.jpg',
        'golden_standard_caption': (
            'MF1 Golden Standard — Yellow demarcation lines, shadow board complete, '
            'blue WIP bins inside tape.'
        ),
        'golden_standard_cues': [
            'Shadow board torque wrenches & gauges 100% hung',
            'Blue WIP bins strictly inside yellow floor lines',
            'Dry epoxy aisle, zero scrap or unlabelled cartons',
        ],
        'critical_gate_title': 'Critical Safety & Scrap Segregation Gate',
        'critical_gate_question': (
            'Walkways free of oil/coolant spills and all red rejection/scrap bins '
            'properly tagged and segregated?'
        ),
        'critical_failure_banner': 'CRITICAL SAFETY ALERT — OIL/SCRAP NON-COMPLIANCE (MF1)',
        'mandatory_overview_label': 'MF1 Yellow Lines & Shadow Board Overview',
        'sub_lines': [
            ('mf1-canopy', 'MF1 Canopy', 'MF1 Receiving Canopy', 14, 14, 72, 326),
            ('mf1-scrap', 'Scrap Yard', 'MF1 Red Scrap & Waste Bay', 14, 344, 72, 52),
            ('mf1-rm', 'Raw Mat Store', 'MF1 Raw Material Store', 130, 18, 245, 156),
            ('mf1-l1', 'MF1-L1', 'MF1 Pump Line 1', 152, 246, 54, 56),
            ('mf1-l2', 'MF1-L2', 'MF1 Pump Line 2', 210, 246, 54, 56),
            ('mf1-l3', 'MF1-L3', 'MF1 Pump Line 3', 268, 246, 54, 56),
            ('mf1-l4', 'MF1-L4', 'MF1 Pump Line 4', 326, 246, 48, 56),
            ('mf1-stock', 'Block Stock MF1', 'MF1 WIP Block Stock', 356, 492, 54, 48),
            ('mf1-locker', 'MF1 Lockers', 'MF1 Changeover & Lockers', 100, 526, 248, 32),
        ],
    },
    {
        'code': 'MF2',
        'short_name': 'MF2',
        'name': 'MF2 - EGR, Cooler & Actuators',
        'lines_summary': 'Actuator-1/2, EMEGR-1/2, Cooler & Dispatch',
        'is_esd_zone': False,
        'golden_standard_photo': '/src/assets/images/golden_mf2_egr_actuators_1797352881723.jpg',
        'golden_standard_caption': (
            'MF2 Golden Standard — Changeover cart parked in yellow bay, hourly board & '
            'SOP updated, Poka-Yoke fixture spotless.'
        ),
        'golden_standard_cues': [
            'Changeover cart aligned inside MF2 yellow floor bay',
            'Hourly production board & Control Plan current',
            'Poka-Yoke fixtures & sensors dust- and oil-free',
        ],
        'critical_gate_title': 'Critical Safety & Scrap Segregation Gate',
        'critical_gate_question': (
            'Walkways free of oil/coolant spills and all red rejection/scrap bins '
            'properly tagged and segregated?'
        ),
        'critical_failure_banner': 'CRITICAL SAFETY ALERT — WALKWAY/SCRAP NON-COMPLIANCE (MF2)',
        'mandatory_overview_label': 'MF2 Changeover Bay & Poka-Yoke Overview',
        'sub_lines': [
            ('mf2-act1', 'ACT-1', 'MF2 Actuator-1 Cell', 222, 398, 66, 40),
            ('mf2-act2', 'ACT-2', 'MF2 Actuator-2 Cell', 294, 398, 66, 40),
            ('mf2-emegr1', 'EMEGR-1', 'MF2 EMEGR-1 & Cooler', 186, 444, 94, 38),
            ('mf2-emegr2', 'EMEGR-2', 'MF2 EMEGR-2 & Cooler', 286, 444, 74, 38),
            ('mf2-off', 'MF2 Office', 'MF2 Control Office', 492, 154, 86, 36),
            ('mf2-canteen', 'MF2+3 Break', 'MF2+3 Break & Briefing', 390, 196, 188, 32),
            ('mf2-dispatch', 'Dispatch WH', 'FG Dispatch Warehouse', 560, 244, 162, 112),
        ],
    },
    {
        'code': 'MF3',
        'short_name': 'MF3',
        'name': 'MF3 - Electronic Throttle Bodies / ETB',
        'lines_summary': 'ESD Protected Area (ETB Cells 1–3, ESD Lab & Office)',
        'is_esd_zone': True,
        'golden_standard_photo': '/src/assets/images/golden_mf3_etb_esd_1797352882201.jpg',
        'golden_standard_caption': (
            'MF3 ETB Golden Standard — Fully buttoned ESD smocks with covered sleeves, '
            'blue ESD matting, signed wrist-strap/footwear log.'
        ),
        'golden_standard_cues': [
            'All operators in buttoned ESD smocks & covered sleeves',
            'ESD footwear & wrist-strap tester log signed for shift',
            'Conductive black trays inside yellow/black ESD tape',
        ],
        'critical_gate_title': 'ZERO-TOLERANCE ESD COMPLIANCE GATE',
        'critical_gate_question': (
            'All operators inside ESD zone wearing fully buttoned ESD suits with covered '
            'sleeves + signed ESD footwear/wrist-strap tester log?'
        ),
        'critical_failure_banner': 'STOP STATION — ESD NON-COMPLIANCE',
        'mandatory_overview_label': 'MF3 ETB ESD Smocks & Ground Tester Log Check',
        'sub_lines': [
            ('mf3-etb1', 'ETB-1', 'MF3 ETB ESD Cell 1', 390, 398, 54, 38),
            ('mf3-etb2', 'ETB-2', 'MF3 ETB ESD Cell 2', 448, 398, 54, 38),
            ('mf3-etb3', 'ETB-3', 'MF3 ETB End-of-Line Test', 390, 442, 112, 42),
            ('mf3-off', 'MF3 ESD Off', 'MF3 ESD Control Office', 390, 154, 96, 36),
            ('mf3-proto', 'ETB Proto', 'ETB Prototype & NPI Cell', 388, 320, 56, 36),
            ('mf3-lab', 'Quality Lab', 'Metrology & ESD Lab', 416, 500, 66, 48),
        ],
    },
    {
        'code': 'M/C',
        'short_name': 'Machining',
        'name': 'Machining Shop',
        'lines_summary': 'CNC Bays A–D, Tool Room, Maintenance & Yard',
        'is_esd_zone': False,
        'golden_standard_photo': '/src/assets/images/golden_machining_cnc_1797352883330.jpg',
        'golden_standard_caption': (
            'CNC Machining Golden Standard — Dry oil-free epoxy aisle, closed chip tray, '
            'red rejection bin tagged in red floor bay.'
        ),
        'golden_standard_cues': [
            'Zero coolant or oil leaks around CNC machine bases',
            'Red rejection/scrap bin tagged & parked in red bay',
            'Chip trays cleared and inspection gauges on shadow rack',
        ],
        'critical_gate_title': 'Critical Coolant Safety & Red Bin Gate',
        'critical_gate_question': (
            'Walkways free of oil/coolant spills and all red rejection/scrap bins '
            'properly tagged and segregated?'
        ),
        'critical_failure_banner': 'CRITICAL SAFETY ALERT — COOLANT SPILL / RED BIN FAILURE (MACHINING)',
        'mandatory_overview_label': 'CNC Aisle Coolant-Free & Red Scrap Bin Overview',
        'sub_lines': [
            ('mach-cnca', 'CNC-A', 'Machining CNC Bay A (VF-6)', 168, 488, 180, 32),
            ('mach-cncb', 'CNC-B', 'Machining CNC Bay B', 98, 344, 68, 52),
            ('mach-cncc', 'CNC-C', 'Machining CNC Bay C', 98, 404, 68, 76),
            ('mach-maint', 'Maint Shop', 'CNC Maintenance & Coolant', 244, 318, 80, 34),
            ('mach-tool', 'Tool Room', 'CNC Preset & Gauge Crib', 452, 244, 96, 70),
            ('mach-yard', 'Plant Yard', 'Outer Perimeter & Chip Yard', 590, 386, 146, 226),
        ],
    },
]

QUESTIONS_SEED = [
    {
        'code': 'Q1',
        'order': 1,
        'pillar': PILLAR_STANDARDIZE,
        'text': 'Does the line or area you visited have the updated version of the 5S standard is available?',
        'options': [
            (1, 'Not available'),
            (2, 'Available but not displayed'),
            (3, 'Available but not readable'),
            (4, 'Available but not accessible for assessment'),
            (5, 'Available and ready for assessment'),
        ],
    },
    {
        'code': 'Q2',
        'order': 2,
        'pillar': PILLAR_SUSTAIN,
        'text': 'Does the line or area you visited have the 5S Zonal/Line Leader Photo available?',
        'options': [
            (1, 'Not available'),
            (2, 'Available but not displayed'),
            (3, 'Available but teared out or not maintained properly'),
            (4, 'Available but not as per standards'),
            (5, 'Available and ready for assessment'),
        ],
    },
    {
        'code': 'Q3',
        'order': 3,
        'pillar': PILLAR_SORT,
        'text': (
            'Do you see any dropped child parts, piece of paper, barcode sticker, cotton, '
            'packaging materials, hand gloves, ESD aprons, etc.?'
        ),
        'options': [
            (1, 'More than seven observations'),
            (2, 'More than five observations'),
            (3, 'More than three observations'),
            (4, 'One or two observations'),
            (5, 'No abnormalities'),
        ],
    },
    {
        'code': 'Q4',
        'order': 4,
        'pillar': PILLAR_SET_IN_ORDER,
        'text': 'Is there a "Place for Everything & Every thing in Place"- assess with area 5S Standard if needed.',
        'options': [
            (1, 'More than seven observations'),
            (2, 'More than five observations'),
            (3, 'More than three observations'),
            (4, 'One or two observations'),
            (5, 'Place for Everything & Every thing in Place'),
        ],
    },
    {
        'code': 'Q5',
        'order': 5,
        'pillar': PILLAR_SET_IN_ORDER,
        'text': 'Are the raw material pallets marked within BLUE floor marking?',
        'options': [
            (1, 'More than three observations'),
            (2, 'More than two observations'),
            (3, 'Parts are not in defined location as well as wrong color coding'),
            (4, 'All parts are inside defined area but marking is not clear'),
            (5, 'All parts are inside defined area properly marked as per 5S standard'),
        ],
    },
    {
        'code': 'Q6',
        'order': 6,
        'pillar': PILLAR_SET_IN_ORDER,
        'text': 'Are the FG pallet(s) marked within GREEN floor marking?',
        'options': [
            (1, 'More than three observations'),
            (2, 'More than two observations'),
            (3, 'Parts are not in defined location as well as wrong color coding'),
            (4, 'All parts are inside defined area but marking is not clear'),
            (5, 'All parts are inside defined area properly marked as per 5S standard'),
        ],
    },
    {
        'code': 'Q7',
        'order': 7,
        'pillar': PILLAR_SET_IN_ORDER,
        'text': 'Are the Empty bin pallets marked within ORANGE floor marking?',
        'options': [
            (1, 'More than three observations'),
            (2, 'More than two observations'),
            (3, 'Parts are not in defined location as well as wrong color coding'),
            (4, 'All parts are inside defined area but marking is not clear'),
            (5, 'All parts are inside defined area properly marked as per 5S standard'),
        ],
    },
    {
        'code': 'Q8',
        'order': 8,
        'pillar': PILLAR_SET_IN_ORDER,
        'text': 'Are the Stations, Cleaning stations, Tool Trolleys, and other items identified within WHITE floor markings?',
        'options': [
            (1, 'More than three observations'),
            (2, 'More than two observations'),
            (3, 'Parts are not in defined location as well as wrong color coding'),
            (4, 'All parts are inside defined area but marking is not clear'),
            (5, 'All parts are inside defined area properly marked as per 5S standard'),
        ],
    },
    {
        'code': 'Q9',
        'order': 9,
        'pillar': PILLAR_SORT,
        'text': 'Are the Scrap materials, Dustbins marked with a RED floor marking Or scrap parts are In Red bins.',
        'options': [
            (1, 'More than three observations'),
            (2, 'More than two observations'),
            (3, 'Parts are not in defined location as well as wrong tags'),
            (4, 'All parts are inside defined area but tag is missing or not available'),
            (5, 'All parts are inside defined area properly marked as per 5S standard'),
        ],
    },
    {
        'code': 'Q10',
        'order': 10,
        'pillar': PILLAR_STANDARDIZE,
        'text': 'Is there an identification label on every file, station, machine, drawer, storage shelf, etc.?',
        'options': [
            (1, 'More than seven observations'),
            (2, 'More than five observations'),
            (3, 'More than three observations'),
            (4, 'One or two observations'),
            (5, 'No abnormalities as per 5S standards'),
        ],
    },
    {
        'code': 'Q11',
        'order': 11,
        'pillar': PILLAR_SHINE,
        'text': 'Does the region, line or station have no debris, such as burrs, chips or dust?',
        'options': [
            (1, 'More than seven observations'),
            (2, 'More than five observations'),
            (3, 'More than three observations'),
            (4, 'One or two observations'),
            (5, 'No abnormalities'),
        ],
    },
]


@transaction.atomic
def run_seed_five_s() -> dict[str, int]:
    """Seed zones, sub-lines and the 11 checklist questions without overwriting existing edits."""
    zones_created = 0
    sub_lines_created = 0
    questions_created = 0
    options_created = 0

    for z_data in ZONES_SEED:
        sub_lines = z_data['sub_lines']
        zone_defaults = {
            'short_name': z_data['short_name'],
            'name': z_data['name'],
            'lines_summary': z_data['lines_summary'],
            'is_esd_zone': z_data['is_esd_zone'],
            'golden_standard_photo': z_data['golden_standard_photo'],
            'golden_standard_caption': z_data['golden_standard_caption'],
            'golden_standard_cues': z_data['golden_standard_cues'],
            'critical_gate_title': z_data['critical_gate_title'],
            'critical_gate_question': z_data['critical_gate_question'],
            'critical_failure_banner': z_data['critical_failure_banner'],
            'mandatory_overview_label': z_data['mandatory_overview_label'],
        }
        zone, created = Zone.objects.get_or_create(code=z_data['code'], defaults=zone_defaults)
        if created:
            zones_created += 1

        for slug, code, name, x, y, w, h in sub_lines:
            _, sl_created = SubLine.objects.get_or_create(
                slug=slug,
                defaults={
                    'zone': zone,
                    'code': code,
                    'name': name,
                    'is_esd_zone': z_data['is_esd_zone'],
                    'map_x': x,
                    'map_y': y,
                    'map_w': w,
                    'map_h': h,
                    'critical_gate_title': z_data['critical_gate_title'],
                    'critical_gate_question': z_data['critical_gate_question'],
                },
            )
            if sl_created:
                sub_lines_created += 1

    for q_data in QUESTIONS_SEED:
        question, q_created = ChecklistQuestion.objects.get_or_create(
            code=q_data['code'],
            zone=None,
            defaults={
                'order': q_data['order'],
                'pillar': q_data['pillar'],
                'text': q_data['text'],
                'active': True,
            },
        )
        if q_created:
            questions_created += 1
            for score, label in q_data['options']:
                _, opt_created = ChecklistOption.objects.get_or_create(
                    question=question,
                    score=score,
                    defaults={'label': label},
                )
                if opt_created:
                    options_created += 1

    return {
        'zones_created': zones_created,
        'sub_lines_created': sub_lines_created,
        'questions_created': questions_created,
        'options_created': options_created,
    }


@transaction.atomic
def import_assignments_csv(csv_path: str | Path) -> int:
    """Load ShiftAssignment rows from an owner-supplied CSV file."""
    path = Path(csv_path)
    if not path.exists():
        raise FileNotFoundError(f'Assignments CSV not found: {csv_path}')

    created_or_updated = 0
    with path.open('r', encoding='utf-8-sig', newline='') as handle:
        reader = csv.DictReader(handle)
        for row_num, raw in enumerate(reader, start=2):
            zone_raw = (raw.get('zone') or '').strip()
            zone = None
            if zone_raw and zone_raw.upper() not in {'PLANT', 'ALL'}:
                norm_zone = normalize_factory_code(zone_raw)
                try:
                    zone = Zone.objects.get(code=norm_zone)
                except Zone.DoesNotExist as exc:
                    raise ValueError(f'Row {row_num}: unknown zone "{zone_raw}"') from exc

            sub_line_raw = (raw.get('sub_line') or '').strip()
            sub_line = None
            if sub_line_raw:
                try:
                    sub_line = SubLine.objects.get(code=sub_line_raw)
                except SubLine.DoesNotExist as exc:
                    raise ValueError(f'Row {row_num}: unknown sub_line "{sub_line_raw}"') from exc
                if zone is not None and sub_line.zone_id != zone.id:
                    raise ValueError(f'Row {row_num}: sub_line "{sub_line_raw}" is not in zone "{zone.code}"')
                if zone is None:
                    zone = sub_line.zone

            shift = (raw.get('shift') or SCOPE_ALL).strip().upper()
            if shift not in (*SHIFT_CODES, SCOPE_ALL):
                raise ValueError(f'Row {row_num}: invalid shift "{shift}"')

            role = (raw.get('role') or '').strip()
            if role not in FIVE_S_ROLES:
                raise ValueError(f'Row {row_num}: invalid role "{role}"')

            username = (raw.get('username') or '').strip()
            if not username:
                raise ValueError(f'Row {row_num}: username is required')

            display_name = (raw.get('display_name') or username).strip()
            raw_uid = (raw.get('user_id') or '').strip()
            user_id = int(raw_uid) if raw_uid else None
            active_raw = (raw.get('active') or 'true').strip().lower()
            active = active_raw in {'1', 'true', 'yes', 'y'}

            ShiftAssignment.objects.update_or_create(
                zone=zone,
                sub_line=sub_line,
                shift=shift,
                role=role,
                username=username,
                defaults={
                    'user_id': user_id,
                    'display_name': display_name,
                    'active': active,
                },
            )
            created_or_updated += 1

    return created_or_updated
