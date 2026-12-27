"""Domain constants shared across the five_s app."""

ROLE_COORDINATOR = 'coordinator'
ROLE_AUDITOR = 'auditor'
ROLE_TEAM_LEADER = 'team_leader'
ROLE_SHIFT_SUPERVISOR = 'shift_supervisor'
ROLE_MF_MANAGER = 'mf_manager'
ROLE_PLANT_HEAD = 'plant_head'

FIVE_S_ROLES = (
    ROLE_COORDINATOR,
    ROLE_AUDITOR,
    ROLE_TEAM_LEADER,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
)

FIVE_S_ROLE_CHOICES = [
    (ROLE_COORDINATOR, '5S Coordinator'),
    (ROLE_AUDITOR, 'Auditor'),
    (ROLE_TEAM_LEADER, 'Team Leader'),
    (ROLE_SHIFT_SUPERVISOR, 'Shift Supervisor'),
    (ROLE_MF_MANAGER, 'Minifactory Manager'),
    (ROLE_PLANT_HEAD, 'Plant Head'),
]

FACTORY_MF1 = 'MF1'
FACTORY_MF2 = 'MF2'
FACTORY_MF3 = 'MF3'
FACTORY_MC = 'M/C'

FACTORY_CODES = (FACTORY_MF1, FACTORY_MF2, FACTORY_MF3, FACTORY_MC)
FACTORY_CHOICES = [
    (FACTORY_MF1, 'MF1 - Pumps'),
    (FACTORY_MF2, 'MF2 - EGR, Cooler & Actuators'),
    (FACTORY_MF3, 'MF3 - Electronic Throttle Bodies / ETB'),
    (FACTORY_MC, 'Machining Shop'),
]

SHIFT_A = 'A'
SHIFT_B = 'B'
SHIFT_C = 'C'
SHIFT_CODES = (SHIFT_A, SHIFT_B, SHIFT_C)
SHIFT_CHOICES = [
    (SHIFT_A, 'Shift A (06:00-14:30)'),
    (SHIFT_B, 'Shift B (14:30-22:30)'),
    (SHIFT_C, 'Shift C (22:30-06:00)'),
]

SCOPE_ALL = 'ALL'


def normalize_factory_code(code: str | None) -> str:
    """Map prototype factory alias MACH to Cockpit code M/C."""
    if not code:
        return ''
    cleaned = str(code).strip().upper()
    if cleaned in {'MACH', 'M/C', 'MC', 'MACHINING'}:
        return FACTORY_MC
    return cleaned


def normalize_scope_list(raw_value, *, is_factory: bool = False) -> tuple[str, ...]:
    """Parse claim list or CSV string into a normalized uppercase tuple."""
    if raw_value is None:
        return ()
    if isinstance(raw_value, str):
        items = [part.strip() for part in raw_value.split(',') if part.strip()]
    elif isinstance(raw_value, (list, tuple, set)):
        items = [str(part).strip() for part in raw_value if str(part).strip()]
    else:
        return ()

    normalized: list[str] = []
    for item in items:
        upper = item.upper()
        if upper == SCOPE_ALL:
            return (SCOPE_ALL,)
        val = normalize_factory_code(upper) if is_factory else upper
        if val and val not in normalized:
            normalized.append(val)
    return tuple(normalized)
