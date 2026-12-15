import json
import uuid
from datetime import datetime
from django.db.models import Q
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from safety.models import (
    SafetyIncident,
    SafetyObservation,
    NearMissReport,
    AccidentReport,
    SafetyCommitteePolicy,
    SafetyCommitteeReview,
    SafetyAuditLog,
    SafetyNotification,
)
from safety.serializers import (
    compute_committee_summary,
    get_or_create_committee_policy,
    serialize_safety_incident,
    serialize_safety_observation,
    serialize_near_miss,
    serialize_accident_report,
    serialize_committee_policy,
    serialize_committee_review,
    serialize_audit_log,
    serialize_notification,
)
from safety.minio_service import upload_base64_image, upload_file_obj
from safety.rbac import get_request_auth


COORDINATOR_OBS_FIELDS = {
    'category', 'ica', 'targetDate', 'icaStatus',
    'why1', 'why2', 'why3', 'why4', 'why5', 'rootCause', 'pca',
    'responsibility', 'dueDate', 'closingDate', 'deltaTimeToClosure',
    'horizontalDeploymentArea', 'horizontalDeploymentStatus', 'coordinatorName',
}

COORDINATOR_NM_FIELDS = {
    'causeOfIncident', 'correctiveActionRecommended', 'actionTargetDate',
    'respForAction', 'correctiveActionTaken', 'horizontalDeploymentIdentify',
    'closingDate', 'coordinatorName',
}

COORDINATOR_ACCIDENT_FIELDS = {
    'investigationDate', 'ishikawaCauses', 'why1', 'why2', 'why3', 'why4', 'why5',
    'rootCauseDescription', 'correctiveActions', 'investigators', 'closingDate',
    'coordinatorNotes', 'medicalClarificationRequested', 'medicalClarificationNote',
}

MEDICAL_ACCIDENT_FIELDS = {
    'recordNo', 'division', 'accidentDate', 'accidentRepDate', 'department',
    'accidentTime', 'leadingActivity', 'leadingActivityOther', 'briefDescription',
    'immediateCorrectiveActions', 'nameOfInjured', 'ticketNo', 'divDepartment',
    'ageGender', 'shift', 'agency', 'exactSite', 'dutyStartTime',
    'resAddressInjured', 'witnesses', 'managerName', 'managerExtn', 'plantHeadName',
    'bodyPartInjured', 'natureOfInjury', 'treatmentGivenOHC', 'injuredSentHospital',
    'resumedDutyDate', 'medicalOfficerName', 'medicalOfficerSign', 'medicalReportDate',
    'mandaysLost', 'medicalClarificationResponse',
}

VALID_DECISIONS = {'Approve', 'Request Clarification', 'Recommend Changes', 'Reject'}


def parse_json_body(request):
    try:
        return json.loads(request.body.decode('utf-8'))
    except Exception:
        return {}


def _now_iso():
    return datetime.utcnow().isoformat() + "Z"


def _log_audit(record_type: str, record_id: str, action: str, auth, details=None):
    return SafetyAuditLog.objects.create(
        id=f"aud-{uuid.uuid4().hex[:16]}",
        recordType=record_type,
        recordId=str(record_id or ''),
        action=action,
        actorUsername=auth.username,
        actorRole=auth.role,
        details=details or {},
    )


def _create_notification(recipient_role='', recipient_username='', record_type='', record_id='', message=''):
    return SafetyNotification.objects.create(
        id=f"ntf-{uuid.uuid4().hex[:16]}",
        recipientRole=recipient_role,
        recipientUsername=recipient_username,
        recordType=record_type,
        recordId=str(record_id or ''),
        message=message,
    )


def _get_record_by_type(record_type: str, record_id: str):
    rt = (record_type or '').lower().strip()
    if rt == 'observation':
        return 'observation', SafetyObservation.objects.get(id=record_id)
    if rt == 'nearmiss':
        return 'nearmiss', NearMissReport.objects.get(id=record_id)
    if rt == 'accident':
        return 'accident', AccidentReport.objects.get(id=record_id)
    raise ValueError("Invalid recordType")


def _sync_overview_status(obj, record_type: str):
    if record_type == 'observation':
        SafetyIncident.objects.filter(id=obj.id).update(
            status='Closed' if obj.status == 'Closed' else 'Open',
            immediateAction=obj.ica or 'Under review by Safety Coordinator',
            closedDate=obj.closingDate or '',
        )
    elif record_type == 'nearmiss':
        SafetyIncident.objects.filter(id=obj.id).update(
            status='Closed' if obj.status == 'Closed' else 'Open',
            immediateAction=obj.correctiveActionTaken or obj.correctiveActionRecommended or '',
            closedDate=obj.closingDate or '',
        )
    elif record_type == 'accident':
        SafetyIncident.objects.filter(id=obj.id).update(
            status='Closed' if obj.status == 'Closed' else 'Open',
            closedDate=obj.closingDate or '',
        )


def _deny_no_access(auth):
    if auth.role == 'none':
        return JsonResponse(
            {"success": False, "error": "Access denied: no active Safety Desk role assigned."},
            status=403,
        )
    return None


# ==============================================================================
# HEALTH CHECK
# ==============================================================================
@require_http_methods(["GET"])
def health_check(request):
    return JsonResponse({
        "status": "healthy",
        "service": "safety_desk_backend",
        "framework": "django",
        "timestamp": datetime.utcnow().isoformat()
    })


# ==============================================================================
# FILE & MEDIA UPLOAD TO MinIO
# ==============================================================================
@csrf_exempt
@require_http_methods(["POST"])
def upload_media(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if request.FILES.get('file'):
        file_obj = request.FILES['file']
        url = upload_file_obj(file_obj, prefix="safety")
        return JsonResponse({"success": True, "url": url})

    data = parse_json_body(request)
    base64_image = data.get('image') or data.get('photo')
    if base64_image:
        url = upload_base64_image(base64_image, prefix="safety")
        return JsonResponse({"success": True, "url": url})

    return JsonResponse({"success": False, "error": "No file or image payload provided"}, status=400)


# ==============================================================================
# SUBMODULE OVERVIEW: SAFETY INCIDENTS API
# ==============================================================================
@csrf_exempt
@require_http_methods(["GET", "POST"])
def safety_incidents_list_create(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if request.method == "GET":
        items = SafetyIncident.objects.all()
        if auth.role == 'initiator':
            items = items.exclude(type='Minor Injury')
        return JsonResponse({
            "success": True,
            "data": [serialize_safety_incident(i, viewer_role=auth.role) for i in items],
        })

    if auth.role not in ('initiator', 'coordinator'):
        return JsonResponse(
            {"success": False, "error": "Current role cannot create overview incidents directly."},
            status=403,
        )

    data = parse_json_body(request)
    incident = SafetyIncident.objects.create(
        id=data.get('id') or f"sf-{int(datetime.utcnow().timestamp() * 1000)}",
        incidentDate=data.get('incidentDate') or datetime.utcnow().strftime('%Y-%m-%d'),
        type=data.get('type') or 'Near Miss',
        area=data.get('area') or '',
        description=data.get('description') or '',
        reportedBy=data.get('reportedBy') or auth.display_name,
        immediateAction=data.get('immediateAction') or '',
        status=data.get('status') or 'Open',
        targetDate=data.get('targetDate') or '',
        closedDate=data.get('closedDate') or ''
    )
    _log_audit('incident', incident.id, 'CREATED', auth)
    return JsonResponse({"success": True, "data": serialize_safety_incident(incident, viewer_role=auth.role)})


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def safety_incident_detail(request, incident_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if auth.role != 'coordinator' and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Only the Safety Coordinator can modify or delete overview incidents."},
            status=403,
        )

    try:
        incident = SafetyIncident.objects.get(id=incident_id)
    except SafetyIncident.DoesNotExist:
        return JsonResponse({"success": False, "error": "Safety Incident not found"}, status=404)

    if request.method == "DELETE":
        incident.delete()
        _log_audit('incident', incident_id, 'DELETED', auth)
        return JsonResponse({"success": True, "message": "Incident deleted"})

    data = parse_json_body(request)
    for field in ['incidentDate', 'type', 'area', 'description', 'reportedBy', 'immediateAction', 'status', 'targetDate', 'closedDate']:
        if field in data:
            setattr(incident, field, data[field])
    incident.save()
    _log_audit('incident', incident.id, 'UPDATED', auth, {'status': incident.status})
    return JsonResponse({"success": True, "data": serialize_safety_incident(incident, viewer_role=auth.role)})


# ==============================================================================
# SUBMODULE 1: SAFETY OBSERVATIONS API
# ==============================================================================
@csrf_exempt
@require_http_methods(["GET", "POST"])
def observations_list_create(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if request.method == "GET":
        qs = SafetyObservation.objects.all()
        if auth.role == 'initiator':
            qs = qs.filter(
                Q(createdByUsername=auth.username)
                | (Q(isRestricted=False) & ~Q(reviewStatus='Draft'))
            )
        elif auth.role == 'committee':
            qs = qs.exclude(reviewStatus='Draft')
        elif auth.role == 'medical_officer':
            qs = qs.filter(Q(isRestricted=False) & ~Q(reviewStatus='Draft'))
        else:
            # Coordinator sees all submitted observations + own drafts
            qs = qs.filter(~Q(reviewStatus='Draft') | Q(createdByUsername=auth.username))

        return JsonResponse({
            "success": True,
            "data": [
                serialize_safety_observation(o, viewer_role=auth.role, viewer_username=auth.username)
                for o in qs
            ],
        })

    # POST create (Initiator or Coordinator)
    if auth.role not in ('initiator', 'coordinator') and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Your role cannot raise Safety Observations."},
            status=403,
        )

    data = parse_json_body(request)
    is_draft = bool(data.get('isDraft')) or data.get('reviewStatus') == 'Draft'

    if auth.role == 'initiator':
        blocked = [f for f in COORDINATOR_OBS_FIELDS if f in data and data.get(f)]
        if blocked or data.get('status') == 'Closed':
            return JsonResponse(
                {"success": False, "error": "Initiators cannot set coordinator investigation or closure fields."},
                status=403,
            )

    count = SafetyObservation.objects.count() + 36
    photo_before = upload_base64_image(data.get('photoBefore', ''), prefix="observations")
    photo_after = upload_base64_image(data.get('photoAfter', ''), prefix="observations") if auth.role == 'coordinator' else ''

    obs_id = data.get('id') or f"so-{int(datetime.utcnow().timestamp() * 1000)}"
    review_status = 'Draft' if is_draft else (data.get('reviewStatus') or 'Pending Committee Review')

    obs = SafetyObservation.objects.create(
        id=obs_id,
        srNo=str(data.get('srNo') or count),
        date=data.get('date') or datetime.utcnow().strftime('%d-%b-%y'),
        shift=data.get('shift') or 'A',
        raisedBy=data.get('raisedBy') or auth.display_name or 'Shopfloor Member',
        minifactory=data.get('minifactory') or 'MF1',
        line=data.get('line') or 'Line 1',
        station=data.get('station') or 'Assembly Station',
        legend=data.get('legend') or 'Unsafe condition',
        beforeCondition=data.get('beforeCondition') or '',
        photoBefore=photo_before,
        photoAfter=photo_after,
        category=(data.get('category') or None) if auth.role == 'coordinator' else None,
        ica=(data.get('ica') or '') if auth.role == 'coordinator' else '',
        targetDate=(data.get('targetDate') or '') if auth.role == 'coordinator' else '',
        icaStatus=(data.get('icaStatus') or 'Open') if auth.role == 'coordinator' else 'Open',
        why1=(data.get('why1') or '') if auth.role == 'coordinator' else '',
        why2=(data.get('why2') or '') if auth.role == 'coordinator' else '',
        why3=(data.get('why3') or '') if auth.role == 'coordinator' else '',
        why4=(data.get('why4') or '') if auth.role == 'coordinator' else '',
        why5=(data.get('why5') or '') if auth.role == 'coordinator' else '',
        rootCause=(data.get('rootCause') or '') if auth.role == 'coordinator' else '',
        pca=(data.get('pca') or '') if auth.role == 'coordinator' else '',
        responsibility=(data.get('responsibility') or '') if auth.role == 'coordinator' else '',
        dueDate=(data.get('dueDate') or '') if auth.role == 'coordinator' else '',
        closingDate=(data.get('closingDate') or '') if auth.role == 'coordinator' else '',
        deltaTimeToClosure=str(data.get('deltaTimeToClosure') or '') if auth.role == 'coordinator' else '',
        status=(data.get('status') or 'Open') if auth.role == 'coordinator' else 'Open',
        horizontalDeploymentArea=(data.get('horizontalDeploymentArea') or '') if auth.role == 'coordinator' else '',
        horizontalDeploymentStatus=(data.get('horizontalDeploymentStatus') or 'Open') if auth.role == 'coordinator' else 'Open',
        coordinatorName=(data.get('coordinatorName') or '') if auth.role == 'coordinator' else '',
        createdById=auth.user_id,
        createdByUsername=auth.username,
        isRestricted=bool(data.get('isRestricted', False)),
        reviewStatus=review_status,
        submittedAt='' if is_draft else _now_iso(),
        assignedReviewers=data.get('assignedReviewers') or [] if auth.role == 'coordinator' else [],
    )

    if not is_draft:
        SafetyIncident.objects.update_or_create(
            id=obs.id,
            defaults={
                "incidentDate": datetime.utcnow().strftime('%Y-%m-%d'),
                "type": 'Unsafe Act' if obs.legend == 'Unsafe act' else 'Unsafe Condition',
                "area": f"{obs.minifactory} - {obs.station}",
                "description": obs.beforeCondition,
                "reportedBy": obs.raisedBy,
                "immediateAction": obs.ica or 'Pending Committee Review',
                "status": 'Closed' if obs.status == 'Closed' else 'Open',
                "targetDate": obs.targetDate or '',
                "closedDate": obs.closingDate or ''
            }
        )
        _create_notification(
            recipient_role='committee',
            record_type='observation',
            record_id=obs.id,
            message=f"New Safety Observation #{obs.srNo} submitted at {obs.minifactory} ({obs.station}) for committee review.",
        )
        _create_notification(
            recipient_role='coordinator',
            record_type='observation',
            record_id=obs.id,
            message=f"New Safety Observation #{obs.srNo} submitted by {obs.raisedBy}.",
        )
        _log_audit('observation', obs.id, 'SUBMITTED', auth, {'srNo': obs.srNo})
    else:
        _log_audit('observation', obs.id, 'DRAFT_SAVED', auth, {'srNo': obs.srNo})

    return JsonResponse({
        "success": True,
        "data": serialize_safety_observation(obs, viewer_role=auth.role, viewer_username=auth.username),
    })


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def observation_detail(request, obs_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    try:
        obs = SafetyObservation.objects.get(id=obs_id)
    except SafetyObservation.DoesNotExist:
        return JsonResponse({"success": False, "error": "Safety Observation not found"}, status=404)

    if request.method == "DELETE":
        if auth.role == 'initiator':
            if obs.createdByUsername != auth.username or obs.reviewStatus != 'Draft':
                return JsonResponse(
                    {"success": False, "error": "Initiators can only delete their own unsubmitted drafts."},
                    status=403,
                )
        elif auth.role != 'coordinator' and not auth.is_superuser:
            return JsonResponse(
                {"success": False, "error": "Your role cannot delete Safety Observations."},
                status=403,
            )
        SafetyIncident.objects.filter(id=obs_id).delete()
        SafetyCommitteeReview.objects.filter(recordType='observation', recordId=obs_id).delete()
        obs.delete()
        _log_audit('observation', obs_id, 'DELETED', auth)
        return JsonResponse({"success": True, "message": "Observation deleted"})

    # PUT update
    if auth.role in ('committee', 'medical_officer'):
        return JsonResponse(
            {"success": False, "error": "Your role cannot modify Safety Observation submissions. Use review or clarification actions instead."},
            status=403,
        )

    data = parse_json_body(request)

    if auth.role == 'initiator':
        is_owner = (obs.createdByUsername == auth.username)
        editable_states = {'Draft', 'Clarification Requested', 'Changes Recommended'}
        if not is_owner:
            return JsonResponse(
                {"success": False, "error": "You can only edit your own Safety Observation records."},
                status=403,
            )
        if obs.reviewStatus not in editable_states or obs.status == 'Closed':
            return JsonResponse(
                {"success": False, "error": "Submitted records cannot be edited unless returned for clarification or reopened by the Coordinator."},
                status=403,
            )
        for f in COORDINATOR_OBS_FIELDS:
            if f in data:
                return JsonResponse(
                    {"success": False, "error": f"Initiators cannot modify coordinator field '{f}'."},
                    status=403,
                )
        if data.get('status') and data.get('status') != obs.status:
            return JsonResponse(
                {"success": False, "error": "Initiators cannot change workflow closure status."},
                status=403,
            )

        initiator_fields = [
            'date', 'shift', 'raisedBy', 'minifactory', 'line', 'station',
            'legend', 'beforeCondition', 'isRestricted', 'clarificationResponse',
        ]
        for field in initiator_fields:
            if field in data:
                setattr(obs, field, data[field])
        if data.get('photoBefore'):
            obs.photoBefore = upload_base64_image(data['photoBefore'], prefix="observations")
        if data.get('clarificationEvidence'):
            obs.clarificationEvidence = upload_base64_image(data['clarificationEvidence'], prefix="observations")
        if data.get('clarificationResponse'):
            obs.clarificationRespondedAt = _now_iso()

        was_draft = obs.reviewStatus == 'Draft'
        should_submit = bool(data.get('submit')) or (
            data.get('reviewStatus') in ('Pending Committee Review', 'Submitted')
        )
        if should_submit:
            obs.reviewStatus = 'Pending Committee Review'
            if not obs.submittedAt:
                obs.submittedAt = _now_iso()
            obs.save()
            SafetyIncident.objects.update_or_create(
                id=obs.id,
                defaults={
                    "incidentDate": datetime.utcnow().strftime('%Y-%m-%d'),
                    "type": 'Unsafe Act' if obs.legend == 'Unsafe act' else 'Unsafe Condition',
                    "area": f"{obs.minifactory} - {obs.station}",
                    "description": obs.beforeCondition,
                    "reportedBy": obs.raisedBy,
                    "immediateAction": obs.ica or 'Pending Committee Review',
                    "status": 'Closed' if obs.status == 'Closed' else 'Open',
                    "targetDate": obs.targetDate or '',
                    "closedDate": obs.closingDate or '',
                }
            )
            _create_notification(
                recipient_role='committee',
                record_type='observation',
                record_id=obs.id,
                message=f"Safety Observation #{obs.srNo} submitted by {obs.raisedBy} for committee review.",
            )
            _create_notification(
                recipient_role='coordinator',
                record_type='observation',
                record_id=obs.id,
                message=f"Safety Observation #{obs.srNo} {'submitted' if was_draft else 'updated with clarification'} by {obs.raisedBy}.",
            )
            _log_audit('observation', obs.id, 'SUBMITTED' if was_draft else 'CLARIFICATION_SUBMITTED', auth)
        else:
            obs.save()
            _log_audit('observation', obs.id, 'DRAFT_UPDATED', auth)

        return JsonResponse({
            "success": True,
            "data": serialize_safety_observation(obs, viewer_role=auth.role, viewer_username=auth.username),
        })

    # Coordinator update
    if obs.reviewStatus == 'Draft' and obs.createdByUsername != auth.username:
        return JsonResponse(
            {"success": False, "error": "Cannot modify another user's unsubmitted draft."},
            status=403,
        )

    if data.get('status') == 'Closed' and obs.status != 'Closed':
        summary = compute_committee_summary('observation', obs.id)
        override_reason = (data.get('overrideReason') or '').strip()
        if summary['outcome'] != 'Approved' and not override_reason:
            return JsonResponse(
                {
                    "success": False,
                    "error": "Mandatory committee review approval is required before closing, or provide an exception overrideReason.",
                },
                status=400,
            )

    if 'photoBefore' in data and data['photoBefore']:
        obs.photoBefore = upload_base64_image(data['photoBefore'], prefix="observations")
    if 'photoAfter' in data and data['photoAfter']:
        obs.photoAfter = upload_base64_image(data['photoAfter'], prefix="observations")

    if data.get('closingDate') and not data.get('deltaTimeToClosure'):
        try:
            created_dt = obs.createdAt
            close_dt = datetime.utcnow()
            diff_days = max(1, (close_dt.date() - created_dt.date()).days)
            obs.deltaTimeToClosure = str(diff_days)
        except Exception:
            obs.deltaTimeToClosure = "1"
    elif 'deltaTimeToClosure' in data:
        obs.deltaTimeToClosure = str(data['deltaTimeToClosure'])

    fields = [
        'srNo', 'date', 'shift', 'raisedBy', 'minifactory', 'line', 'station',
        'legend', 'beforeCondition', 'category', 'ica', 'targetDate', 'icaStatus',
        'why1', 'why2', 'why3', 'why4', 'why5', 'rootCause', 'pca',
        'responsibility', 'dueDate', 'closingDate', 'status',
        'horizontalDeploymentArea', 'horizontalDeploymentStatus', 'coordinatorName',
        'isRestricted', 'assignedReviewers',
    ]
    for field in fields:
        if field in data:
            setattr(obs, field, data[field])

    obs.save()
    _sync_overview_status(obs, 'observation')
    _log_audit(
        'observation',
        obs.id,
        'COORDINATOR_UPDATED',
        auth,
        {
            'status': obs.status,
            'overrideReason': data.get('overrideReason', ''),
        },
    )

    return JsonResponse({
        "success": True,
        "data": serialize_safety_observation(obs, viewer_role=auth.role, viewer_username=auth.username),
    })


# ==============================================================================
# SUBMODULE 2: NEAR MISS INCIDENT REPORTS API
# ==============================================================================
@csrf_exempt
@require_http_methods(["GET", "POST"])
def nearmiss_list_create(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if request.method == "GET":
        qs = NearMissReport.objects.all()
        if auth.role == 'initiator':
            qs = qs.filter(
                Q(createdByUsername=auth.username)
                | (Q(isRestricted=False) & ~Q(reviewStatus='Draft'))
            )
        elif auth.role == 'committee':
            qs = qs.exclude(reviewStatus='Draft')
        elif auth.role == 'medical_officer':
            qs = qs.filter(Q(isRestricted=False) & ~Q(reviewStatus='Draft'))
        else:
            qs = qs.filter(~Q(reviewStatus='Draft') | Q(createdByUsername=auth.username))

        return JsonResponse({
            "success": True,
            "data": [
                serialize_near_miss(n, viewer_role=auth.role, viewer_username=auth.username)
                for n in qs
            ],
        })

    if auth.role not in ('initiator', 'coordinator') and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Your role cannot submit Near Miss reports."},
            status=403,
        )

    data = parse_json_body(request)
    is_draft = bool(data.get('isDraft')) or data.get('reviewStatus') == 'Draft'

    if auth.role == 'initiator':
        blocked = [f for f in COORDINATOR_NM_FIELDS if f in data and data.get(f)]
        if blocked or data.get('status') == 'Closed':
            return JsonResponse(
                {"success": False, "error": "Initiators cannot set coordinator investigation or closure fields."},
                status=403,
            )

    count = NearMissReport.objects.count() + 1
    photo_evidence = upload_base64_image(data.get('photoEvidence') or data.get('photoBefore', ''), prefix="nearmiss")
    photo_after = upload_base64_image(data.get('photoAfter', ''), prefix="nearmiss") if auth.role == 'coordinator' else ''

    nm_id = data.get('id') or f"nm-{int(datetime.utcnow().timestamp() * 1000)}"
    review_status = 'Draft' if is_draft else (data.get('reviewStatus') or 'Pending Committee Review')

    nm = NearMissReport.objects.create(
        id=nm_id,
        srNo=str(data.get('srNo') or count),
        incidentDate=data.get('incidentDate') or datetime.utcnow().strftime('%d-%b-%y'),
        incidentTime=data.get('incidentTime') or datetime.utcnow().strftime('%H:%M'),
        incidentType=data.get('incidentType') or 'Other',
        deptPlant=data.get('deptPlant') or 'MF1',
        incidentReportedBy=data.get('incidentReportedBy') or auth.display_name or 'Shopfloor Member',
        personInvolvedName=data.get('personInvolvedName') or '',
        ticketNo=data.get('ticketNo') or '',
        exactLocation=data.get('exactLocation') or '',
        briefDescription=data.get('briefDescription') or '',
        photoEvidence=photo_evidence,
        photoBefore=photo_evidence,
        photoAfter=photo_after,
        causeOfIncident=(data.get('causeOfIncident') or '') if auth.role == 'coordinator' else '',
        correctiveActionRecommended=(data.get('correctiveActionRecommended') or '') if auth.role == 'coordinator' else '',
        actionTargetDate=(data.get('actionTargetDate') or '') if auth.role == 'coordinator' else '',
        respForAction=(data.get('respForAction') or '') if auth.role == 'coordinator' else '',
        correctiveActionTaken=(data.get('correctiveActionTaken') or '') if auth.role == 'coordinator' else '',
        horizontalDeploymentIdentify=(data.get('horizontalDeploymentIdentify') or 'NA') if auth.role == 'coordinator' else 'NA',
        closingDate=(data.get('closingDate') or '') if auth.role == 'coordinator' else '',
        status=(data.get('status') or 'Open') if auth.role == 'coordinator' else 'Open',
        coordinatorName=(data.get('coordinatorName') or '') if auth.role == 'coordinator' else '',
        createdById=auth.user_id,
        createdByUsername=auth.username,
        isRestricted=bool(data.get('isRestricted', False)),
        reviewStatus=review_status,
        submittedAt='' if is_draft else _now_iso(),
        assignedReviewers=data.get('assignedReviewers') or [] if auth.role == 'coordinator' else [],
    )

    if not is_draft:
        SafetyIncident.objects.update_or_create(
            id=nm.id,
            defaults={
                "incidentDate": datetime.utcnow().strftime('%Y-%m-%d'),
                "type": 'Near Miss',
                "area": f"{nm.deptPlant} - {nm.exactLocation}",
                "description": nm.briefDescription,
                "reportedBy": nm.incidentReportedBy,
                "immediateAction": nm.correctiveActionRecommended or 'Pending Committee Review',
                "status": 'Closed' if nm.status == 'Closed' else 'Open',
                "targetDate": nm.actionTargetDate or '',
                "closedDate": nm.closingDate or ''
            }
        )
        _create_notification(
            recipient_role='committee',
            record_type='nearmiss',
            record_id=nm.id,
            message=f"New Near Miss #{nm.srNo} reported at {nm.deptPlant} ({nm.exactLocation}) for committee review.",
        )
        _create_notification(
            recipient_role='coordinator',
            record_type='nearmiss',
            record_id=nm.id,
            message=f"New Near Miss #{nm.srNo} submitted by {nm.incidentReportedBy}.",
        )
        _log_audit('nearmiss', nm.id, 'SUBMITTED', auth, {'srNo': nm.srNo})
    else:
        _log_audit('nearmiss', nm.id, 'DRAFT_SAVED', auth, {'srNo': nm.srNo})

    return JsonResponse({
        "success": True,
        "data": serialize_near_miss(nm, viewer_role=auth.role, viewer_username=auth.username),
    })


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def nearmiss_detail(request, nm_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    try:
        nm = NearMissReport.objects.get(id=nm_id)
    except NearMissReport.DoesNotExist:
        return JsonResponse({"success": False, "error": "Near Miss Report not found"}, status=404)

    if request.method == "DELETE":
        if auth.role == 'initiator':
            if nm.createdByUsername != auth.username or nm.reviewStatus != 'Draft':
                return JsonResponse(
                    {"success": False, "error": "Initiators can only delete their own unsubmitted drafts."},
                    status=403,
                )
        elif auth.role != 'coordinator' and not auth.is_superuser:
            return JsonResponse(
                {"success": False, "error": "Your role cannot delete Near Miss reports."},
                status=403,
            )
        SafetyIncident.objects.filter(id=nm_id).delete()
        SafetyCommitteeReview.objects.filter(recordType='nearmiss', recordId=nm_id).delete()
        nm.delete()
        _log_audit('nearmiss', nm_id, 'DELETED', auth)
        return JsonResponse({"success": True, "message": "Near Miss Report deleted"})

    if auth.role in ('committee', 'medical_officer'):
        return JsonResponse(
            {"success": False, "error": "Your role cannot modify Near Miss submissions directly."},
            status=403,
        )

    data = parse_json_body(request)

    if auth.role == 'initiator':
        is_owner = (nm.createdByUsername == auth.username)
        editable_states = {'Draft', 'Clarification Requested', 'Changes Recommended'}
        if not is_owner:
            return JsonResponse(
                {"success": False, "error": "You can only edit your own Near Miss records."},
                status=403,
            )
        if nm.reviewStatus not in editable_states or nm.status == 'Closed':
            return JsonResponse(
                {"success": False, "error": "Submitted records cannot be edited unless returned for clarification or reopened by the Coordinator."},
                status=403,
            )
        for f in COORDINATOR_NM_FIELDS:
            if f in data:
                return JsonResponse(
                    {"success": False, "error": f"Initiators cannot modify coordinator field '{f}'."},
                    status=403,
                )
        if data.get('status') and data.get('status') != nm.status:
            return JsonResponse(
                {"success": False, "error": "Initiators cannot change workflow closure status."},
                status=403,
            )

        initiator_fields = [
            'incidentDate', 'incidentTime', 'incidentType', 'deptPlant',
            'incidentReportedBy', 'personInvolvedName', 'ticketNo',
            'exactLocation', 'briefDescription', 'isRestricted', 'clarificationResponse',
        ]
        for field in initiator_fields:
            if field in data:
                setattr(nm, field, data[field])
        if data.get('photoEvidence') or data.get('photoBefore'):
            url = upload_base64_image(data.get('photoEvidence') or data.get('photoBefore'), prefix="nearmiss")
            nm.photoEvidence = url
            nm.photoBefore = url
        if data.get('clarificationEvidence'):
            nm.clarificationEvidence = upload_base64_image(data['clarificationEvidence'], prefix="nearmiss")
        if data.get('clarificationResponse'):
            nm.clarificationRespondedAt = _now_iso()

        was_draft = nm.reviewStatus == 'Draft'
        should_submit = bool(data.get('submit')) or (
            data.get('reviewStatus') in ('Pending Committee Review', 'Submitted')
        )
        if should_submit:
            nm.reviewStatus = 'Pending Committee Review'
            if not nm.submittedAt:
                nm.submittedAt = _now_iso()
            nm.save()
            SafetyIncident.objects.update_or_create(
                id=nm.id,
                defaults={
                    "incidentDate": datetime.utcnow().strftime('%Y-%m-%d'),
                    "type": 'Near Miss',
                    "area": f"{nm.deptPlant} - {nm.exactLocation}",
                    "description": nm.briefDescription,
                    "reportedBy": nm.incidentReportedBy,
                    "immediateAction": nm.correctiveActionRecommended or 'Pending Committee Review',
                    "status": 'Closed' if nm.status == 'Closed' else 'Open',
                    "targetDate": nm.actionTargetDate or '',
                    "closedDate": nm.closingDate or '',
                }
            )
            _create_notification(
                recipient_role='committee',
                record_type='nearmiss',
                record_id=nm.id,
                message=f"Near Miss #{nm.srNo} submitted by {nm.incidentReportedBy} for committee review.",
            )
            _log_audit('nearmiss', nm.id, 'SUBMITTED' if was_draft else 'CLARIFICATION_SUBMITTED', auth)
        else:
            nm.save()
            _log_audit('nearmiss', nm.id, 'DRAFT_UPDATED', auth)

        return JsonResponse({
            "success": True,
            "data": serialize_near_miss(nm, viewer_role=auth.role, viewer_username=auth.username),
        })

    # Coordinator update
    if nm.reviewStatus == 'Draft' and nm.createdByUsername != auth.username:
        return JsonResponse(
            {"success": False, "error": "Cannot modify another user's unsubmitted draft."},
            status=403,
        )

    if data.get('status') == 'Closed' and nm.status != 'Closed':
        summary = compute_committee_summary('nearmiss', nm.id)
        override_reason = (data.get('overrideReason') or '').strip()
        if summary['outcome'] != 'Approved' and not override_reason:
            return JsonResponse(
                {
                    "success": False,
                    "error": "Mandatory committee review approval is required before closing, or provide an exception overrideReason.",
                },
                status=400,
            )

    if 'photoEvidence' in data and data['photoEvidence']:
        url = upload_base64_image(data['photoEvidence'], prefix="nearmiss")
        nm.photoEvidence = url
        nm.photoBefore = url
    if 'photoAfter' in data and data['photoAfter']:
        nm.photoAfter = upload_base64_image(data['photoAfter'], prefix="nearmiss")

    fields = [
        'srNo', 'incidentDate', 'incidentTime', 'incidentType', 'deptPlant',
        'incidentReportedBy', 'personInvolvedName', 'ticketNo', 'exactLocation',
        'briefDescription', 'causeOfIncident', 'correctiveActionRecommended',
        'actionTargetDate', 'respForAction', 'correctiveActionTaken',
        'horizontalDeploymentIdentify', 'closingDate', 'status', 'coordinatorName',
        'isRestricted', 'assignedReviewers',
    ]
    for field in fields:
        if field in data:
            setattr(nm, field, data[field])

    nm.save()
    _sync_overview_status(nm, 'nearmiss')
    _log_audit(
        'nearmiss',
        nm.id,
        'COORDINATOR_UPDATED',
        auth,
        {'status': nm.status, 'overrideReason': data.get('overrideReason', '')},
    )

    return JsonResponse({
        "success": True,
        "data": serialize_near_miss(nm, viewer_role=auth.role, viewer_username=auth.username),
    })


# ==============================================================================
# SUBMODULE 3: ACCIDENT REPORTS API (KSPG/EHS - Doctor & Coordinator)
# ==============================================================================
@csrf_exempt
@require_http_methods(["GET", "POST"])
def accidents_list_create(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if request.method == "GET":
        if auth.role == 'initiator':
            return JsonResponse(
                {"success": False, "error": "Safety Initiators cannot access confidential Accident & Medical reports."},
                status=403,
            )
        items = AccidentReport.objects.all()
        return JsonResponse({
            "success": True,
            "data": [
                serialize_accident_report(a, viewer_role=auth.role, viewer_username=auth.username)
                for a in items
            ],
        })

    # POST create (Medical Officer / Doctor only)
    if auth.role != 'medical_officer' and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Only the Medical Officer can create and submit Accident & Medical reports."},
            status=403,
        )

    data = parse_json_body(request)
    count = AccidentReport.objects.count() + 3
    record_no = data.get('recordNo') or f"CR/{str(count).zfill(2)}"

    photo_before = upload_base64_image(data.get('photoBefore', ''), prefix="accidents")
    photo_after = upload_base64_image(data.get('photoAfter', ''), prefix="accidents")

    acc_id = data.get('id') or f"acc-{int(datetime.utcnow().timestamp() * 1000)}"
    acc = AccidentReport.objects.create(
        id=acc_id,
        recordNo=record_no,
        division=data.get('division') or 'Pierburg',
        accidentDate=data.get('accidentDate') or datetime.utcnow().strftime('%d-%m-%Y'),
        accidentRepDate=data.get('accidentRepDate') or datetime.utcnow().strftime('%d/%m/%Y'),
        department=data.get('department') or 'Pierburg (Module line 1)',
        accidentTime=data.get('accidentTime') or datetime.utcnow().strftime('%H:%M'),
        leadingActivity=data.get('leadingActivity') or ['M/c. Operation'],
        leadingActivityOther=data.get('leadingActivityOther') or '',
        briefDescription=data.get('briefDescription') or '',
        immediateCorrectiveActions=data.get('immediateCorrectiveActions') or 'Send to 1st aid in company dispensary',
        nameOfInjured=data.get('nameOfInjured') or '',
        ticketNo=data.get('ticketNo') or '',
        divDepartment=data.get('divDepartment') or 'PIERBURG',
        ageGender=data.get('ageGender') or '',
        shift=data.get('shift') or 'SECOND SHIFT',
        agency=data.get('agency') or '',
        exactSite=data.get('exactSite') or '',
        dutyStartTime=data.get('dutyStartTime') or '08:00 AM',
        resAddressInjured=data.get('resAddressInjured') or '',
        witnesses=data.get('witnesses') or [],
        managerName=data.get('managerName') or '',
        managerExtn=data.get('managerExtn') or '',
        plantHeadName=data.get('plantHeadName') or '',
        bodyPartInjured=data.get('bodyPartInjured') or '',
        natureOfInjury=data.get('natureOfInjury') or '',
        treatmentGivenOHC=data.get('treatmentGivenOHC') or '',
        injuredSentHospital=data.get('injuredSentHospital') or 'Dispensary OHC only',
        resumedDutyDate=data.get('resumedDutyDate') or '',
        mandaysLost=int(data.get('mandaysLost') or 0),
        medicalOfficerName=data.get('medicalOfficerName') or auth.display_name or 'Dr. ARJUN CHOUDHARY',
        medicalOfficerSign=data.get('medicalOfficerSign') or '',
        medicalReportDate=data.get('medicalReportDate') or datetime.utcnow().strftime('%d/%m/%Y'),
        status='Reported by Doctor',
        photoBefore=photo_before,
        photoAfter=photo_after,
        createdById=auth.user_id,
        createdByUsername=auth.username,
        isRestricted=True,
        reviewStatus='Pending Committee Review',
    )

    SafetyIncident.objects.update_or_create(
        id=acc.id,
        defaults={
            "incidentDate": datetime.utcnow().strftime('%Y-%m-%d'),
            "type": 'Minor Injury',
            "area": f"{acc.division} - {acc.exactSite or acc.department}",
            "description": f"[Accident {acc.recordNo}] Safety incident at {acc.exactSite or acc.department}: {acc.briefDescription}",
            "reportedBy": f"{acc.medicalOfficerName} (Medical Officer)",
            "immediateAction": acc.immediateCorrectiveActions,
            "status": 'Open',
            "targetDate": '',
            "closedDate": ''
        }
    )

    _create_notification(
        recipient_role='coordinator',
        record_type='accident',
        record_id=acc.id,
        message=f"Accident Report {acc.recordNo} filed by Medical Officer ({acc.medicalOfficerName}).",
    )
    _create_notification(
        recipient_role='committee',
        record_type='accident',
        record_id=acc.id,
        message=f"Accident Report {acc.recordNo} queued for safety review (restricted medical summary).",
    )
    _log_audit('accident', acc.id, 'ACCIDENT_REPORTED', auth, {'recordNo': acc.recordNo})

    return JsonResponse({
        "success": True,
        "data": serialize_accident_report(acc, viewer_role=auth.role, viewer_username=auth.username),
    })


@csrf_exempt
@require_http_methods(["PUT", "DELETE"])
def accident_detail(request, acc_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    try:
        acc = AccidentReport.objects.get(id=acc_id)
    except AccidentReport.DoesNotExist:
        return JsonResponse({"success": False, "error": "Accident Report not found"}, status=404)

    if request.method == "DELETE":
        if auth.role != 'coordinator' and not auth.is_superuser:
            return JsonResponse(
                {"success": False, "error": "Only the Safety Coordinator can delete Accident Reports."},
                status=403,
            )
        SafetyIncident.objects.filter(id=acc_id).delete()
        SafetyCommitteeReview.objects.filter(recordType='accident', recordId=acc_id).delete()
        acc.delete()
        _log_audit('accident', acc_id, 'DELETED', auth)
        return JsonResponse({"success": True, "message": "Accident Report deleted"})

    if auth.role in ('initiator', 'committee'):
        return JsonResponse(
            {"success": False, "error": "Your role cannot modify Accident Report records."},
            status=403,
        )

    data = parse_json_body(request)

    if auth.role == 'medical_officer':
        blocked = [f for f in COORDINATOR_ACCIDENT_FIELDS if f in data and data.get(f)]
        if blocked or data.get('status') in ('Closed', 'Under Coordinator Investigation', 'Actions In-Progress'):
            return JsonResponse(
                {"success": False, "error": "Medical Officer cannot conduct coordinator investigation or close the safety case."},
                status=403,
            )

        if 'photoBefore' in data and data['photoBefore']:
            acc.photoBefore = upload_base64_image(data['photoBefore'], prefix="accidents")

        for field in MEDICAL_ACCIDENT_FIELDS:
            if field in data and field != 'mandaysLost':
                setattr(acc, field, data[field])

        if 'mandaysLost' in data:
            try:
                acc.mandaysLost = int(data['mandaysLost'])
            except (ValueError, TypeError):
                pass

        if data.get('medicalClarificationResponse'):
            acc.medicalClarificationRequested = False
            acc.medicalClarificationRespondedAt = _now_iso()
            acc.reviewStatus = 'Pending Committee Review'
            _create_notification(
                recipient_role='coordinator',
                record_type='accident',
                record_id=acc.id,
                message=f"Medical Officer submitted medical clarification for Accident {acc.recordNo}.",
            )

        acc.save()
        _log_audit('accident', acc.id, 'MEDICAL_UPDATED', auth)
        return JsonResponse({
            "success": True,
            "data": serialize_accident_report(acc, viewer_role=auth.role, viewer_username=auth.username),
        })

    # Coordinator update
    if data.get('status') == 'Closed' and acc.status != 'Closed':
        summary = compute_committee_summary('accident', acc.id)
        override_reason = (data.get('overrideReason') or '').strip()
        if summary['outcome'] != 'Approved' and not override_reason:
            return JsonResponse(
                {
                    "success": False,
                    "error": "Mandatory committee review approval is required before closing, or provide an exception overrideReason.",
                },
                status=400,
            )

    if 'photoAfter' in data and data['photoAfter']:
        acc.photoAfter = upload_base64_image(data['photoAfter'], prefix="accidents")

    allowed_coord = list(COORDINATOR_ACCIDENT_FIELDS | {'status', 'assignedReviewers'})
    for field in allowed_coord:
        if field in data:
            setattr(acc, field, data[field])

    acc.save()
    _sync_overview_status(acc, 'accident')
    _log_audit(
        'accident',
        acc.id,
        'COORDINATOR_INVESTIGATION_UPDATED',
        auth,
        {'status': acc.status, 'overrideReason': data.get('overrideReason', '')},
    )

    return JsonResponse({
        "success": True,
        "data": serialize_accident_report(acc, viewer_role=auth.role, viewer_username=auth.username),
    })


# ==============================================================================
# COMMITTEE GOVERNANCE, REVIEWS, CLARIFICATION, REOPEN, CLOSE & AUDIT APIs
# ==============================================================================
@csrf_exempt
@require_http_methods(["GET", "PUT"])
def committee_policy_detail(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    policy = get_or_create_committee_policy()
    if request.method == "GET":
        return JsonResponse({"success": True, "data": serialize_committee_policy(policy)})

    if auth.role != 'coordinator' and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Only the Safety Coordinator can manage committee membership and quorum policy."},
            status=403,
        )

    data = parse_json_body(request)
    if 'quorumCount' in data:
        try:
            policy.quorumCount = max(1, int(data['quorumCount']))
        except (ValueError, TypeError):
            pass
    if data.get('approvalRule') in ('majority', 'unanimous', 'any_one'):
        policy.approvalRule = data['approvalRule']
    if data.get('decisionVisibility') in ('transparent', 'after_vote'):
        policy.decisionVisibility = data['decisionVisibility']
    if 'eligibleReviewers' in data and isinstance(data['eligibleReviewers'], list):
        policy.eligibleReviewers = data['eligibleReviewers']
    policy.updatedBy = auth.username
    policy.save()

    _log_audit('policy', 'default', 'COMMITTEE_POLICY_UPDATED', auth, serialize_committee_policy(policy))
    return JsonResponse({"success": True, "data": serialize_committee_policy(policy)})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def committee_reviews_list_create(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if request.method == "GET":
        record_type = request.GET.get('recordType')
        record_id = request.GET.get('recordId')
        if not record_type or not record_id:
            return JsonResponse({"success": False, "error": "recordType and recordId are required"}, status=400)
        summary = compute_committee_summary(
            record_type, record_id, viewer_role=auth.role, viewer_username=auth.username
        )
        return JsonResponse({"success": True, "data": summary})

    # POST cast individual reviewer decision
    if auth.role != 'committee' and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Only Safety Review Committee members can cast review decisions."},
            status=403,
        )

    data = parse_json_body(request)
    record_type = (data.get('recordType') or '').lower().strip()
    record_id = data.get('recordId') or ''
    decision = data.get('decision') or ''
    remarks = (data.get('remarks') or '').strip()

    if decision not in VALID_DECISIONS:
        return JsonResponse(
            {"success": False, "error": f"Decision must be one of: {', '.join(sorted(VALID_DECISIONS))}"},
            status=400,
        )

    try:
        rt, obj = _get_record_by_type(record_type, record_id)
    except (ValueError, SafetyObservation.DoesNotExist, NearMissReport.DoesNotExist, AccidentReport.DoesNotExist):
        return JsonResponse({"success": False, "error": "Target safety record not found"}, status=404)

    if obj.reviewStatus == 'Draft':
        return JsonResponse({"success": False, "error": "Cannot review an unsubmitted draft."}, status=400)

    # Prevent altering another reviewer's vote; always key by the verified caller's username
    review, created = SafetyCommitteeReview.objects.update_or_create(
        recordType=rt,
        recordId=record_id,
        reviewerUsername=auth.username,
        defaults={
            'reviewerName': auth.display_name or auth.username,
            'decision': decision,
            'remarks': remarks,
        }
    )

    summary = compute_committee_summary(
        rt, record_id, viewer_role=auth.role, viewer_username=auth.username, assigned_reviewers=obj.assignedReviewers
    )
    obj.reviewStatus = summary['outcome']

    if decision == 'Request Clarification':
        if rt == 'accident':
            obj.medicalClarificationRequested = True
            obj.medicalClarificationNote = remarks or "Committee requested medical clarification."
            _create_notification(
                recipient_role='medical_officer',
                record_type=rt,
                record_id=obj.id,
                message=f"Committee requested clarification on Accident {obj.recordNo}: {remarks}",
            )
        else:
            obj.clarificationRequestNote = remarks or "Committee requested clarification."
            obj.clarificationRequestedBy = auth.display_name or auth.username
            obj.clarificationRequestedAt = _now_iso()
            _create_notification(
                recipient_username=obj.createdByUsername,
                recipient_role='initiator',
                record_type=rt,
                record_id=obj.id,
                message=f"Committee requested clarification on {rt} #{obj.srNo}: {remarks}",
            )
    elif summary['outcome'] in ('Approved', 'Rejected', 'Changes Recommended'):
        _create_notification(
            recipient_role='coordinator',
            record_type=rt,
            record_id=obj.id,
            message=f"Committee review outcome for {rt} {obj.id} is now '{summary['outcome']}'.",
        )
        if rt != 'accident' and obj.createdByUsername:
            _create_notification(
                recipient_username=obj.createdByUsername,
                recipient_role='initiator',
                record_type=rt,
                record_id=obj.id,
                message=f"Your submission status updated to '{summary['outcome']}'.",
            )

    obj.save()
    _log_audit(
        rt,
        obj.id,
        'COMMITTEE_DECISION_CAST' if created else 'COMMITTEE_DECISION_UPDATED',
        auth,
        {'decision': decision, 'remarks': remarks, 'aggregatedOutcome': summary['outcome']},
    )

    return JsonResponse({
        "success": True,
        "data": {
            "review": serialize_committee_review(review),
            "summary": summary,
            "reviewStatus": obj.reviewStatus,
        },
    })


@csrf_exempt
@require_http_methods(["POST"])
def record_assign_reviewers(request, record_type, record_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if auth.role != 'coordinator' and not auth.is_superuser:
        return JsonResponse(
            {"success": False, "error": "Only the Safety Coordinator can assign or reassign reviewers."},
            status=403,
        )

    try:
        rt, obj = _get_record_by_type(record_type, record_id)
    except Exception:
        return JsonResponse({"success": False, "error": "Record not found"}, status=404)

    data = parse_json_body(request)
    reviewers = data.get('reviewers') or []
    if not isinstance(reviewers, list):
        return JsonResponse({"success": False, "error": "reviewers must be a list"}, status=400)

    obj.assignedReviewers = reviewers
    obj.save()
    for rev in reviewers:
        uname = rev.get('username') if isinstance(rev, dict) else str(rev)
        _create_notification(
            recipient_username=uname,
            recipient_role='committee',
            record_type=rt,
            record_id=obj.id,
            message=f"You have been assigned to review {rt} ({obj.id}).",
        )
    _log_audit(rt, obj.id, 'REVIEWERS_ASSIGNED', auth, {'assignedReviewers': reviewers})

    return JsonResponse({"success": True, "data": {"assignedReviewers": obj.assignedReviewers}})


@csrf_exempt
@require_http_methods(["POST"])
def record_clarification(request, record_type, record_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    try:
        rt, obj = _get_record_by_type(record_type, record_id)
    except Exception:
        return JsonResponse({"success": False, "error": "Record not found"}, status=404)

    data = parse_json_body(request)
    action = (data.get('action') or 'request').lower().strip()

    if action == 'request':
        if auth.role not in ('coordinator', 'committee') and not auth.is_superuser:
            return JsonResponse({"success": False, "error": "Only Coordinator or Committee can request clarification."}, status=403)
        note = (data.get('note') or '').strip()
        if not note:
            return JsonResponse({"success": False, "error": "Clarification note is required."}, status=400)

        obj.reviewStatus = 'Clarification Requested'
        if rt == 'accident':
            obj.medicalClarificationRequested = True
            obj.medicalClarificationNote = note
            _create_notification(
                recipient_role='medical_officer',
                record_type=rt,
                record_id=obj.id,
                message=f"Medical clarification requested on Accident {obj.recordNo}: {note}",
            )
        else:
            obj.clarificationRequestNote = note
            obj.clarificationRequestedBy = auth.display_name or auth.username
            obj.clarificationRequestedAt = _now_iso()
            _create_notification(
                recipient_username=obj.createdByUsername,
                recipient_role='initiator',
                record_type=rt,
                record_id=obj.id,
                message=f"Clarification requested on {rt} #{obj.srNo}: {note}",
            )
        obj.save()
        _log_audit(rt, obj.id, 'CLARIFICATION_REQUESTED', auth, {'note': note})
        return JsonResponse({"success": True, "data": {"reviewStatus": obj.reviewStatus}})

    if action == 'respond':
        response_text = (data.get('response') or '').strip()
        evidence = data.get('evidence') or ''
        if not response_text and not evidence:
            return JsonResponse({"success": False, "error": "Clarification response or evidence is required."}, status=400)

        if rt == 'accident':
            if auth.role != 'medical_officer' and not auth.is_superuser:
                return JsonResponse({"success": False, "error": "Only the Medical Officer can provide medical clarification."}, status=403)
            obj.medicalClarificationResponse = response_text
            obj.medicalClarificationRequested = False
            obj.medicalClarificationRespondedAt = _now_iso()
            obj.reviewStatus = 'Pending Committee Review'
            obj.save()
            _create_notification(
                recipient_role='coordinator',
                record_type=rt,
                record_id=obj.id,
                message=f"Medical Officer responded to clarification on Accident {obj.recordNo}.",
            )
        else:
            if auth.role == 'initiator' and obj.createdByUsername != auth.username:
                return JsonResponse({"success": False, "error": "Only the report creator can submit clarification."}, status=403)
            if auth.role not in ('initiator', 'coordinator') and not auth.is_superuser:
                return JsonResponse({"success": False, "error": "Forbidden"}, status=403)
            obj.clarificationResponse = response_text
            if evidence:
                obj.clarificationEvidence = upload_base64_image(evidence, prefix="clarifications")
            obj.clarificationRespondedAt = _now_iso()
            obj.reviewStatus = 'Pending Committee Review'
            obj.save()
            _create_notification(
                recipient_role='committee',
                record_type=rt,
                record_id=obj.id,
                message=f"Initiator provided clarification on {rt} #{obj.srNo}. Ready for committee re-review.",
            )
            _create_notification(
                recipient_role='coordinator',
                record_type=rt,
                record_id=obj.id,
                message=f"Initiator provided clarification on {rt} #{obj.srNo}.",
            )

        _log_audit(rt, obj.id, 'CLARIFICATION_RESPONDED', auth, {'response': response_text})
        return JsonResponse({"success": True, "data": {"reviewStatus": obj.reviewStatus}})

    return JsonResponse({"success": False, "error": "Unknown clarification action"}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def record_reopen(request, record_type, record_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if auth.role != 'coordinator' and not auth.is_superuser:
        return JsonResponse({"success": False, "error": "Only the Safety Coordinator can reopen records."}, status=403)

    try:
        rt, obj = _get_record_by_type(record_type, record_id)
    except Exception:
        return JsonResponse({"success": False, "error": "Record not found"}, status=404)

    data = parse_json_body(request)
    reason = (data.get('reason') or '').strip()
    if not reason:
        return JsonResponse({"success": False, "error": "A reopen reason is required for audit compliance."}, status=400)

    obj.reopenReason = reason
    obj.reopenedAt = _now_iso()
    obj.reopenedBy = auth.display_name or auth.username
    obj.closingDate = ''
    obj.reviewStatus = 'Changes Recommended' if rt != 'accident' else 'Pending Committee Review'
    if rt == 'accident':
        obj.status = 'Under Coordinator Investigation'
    else:
        obj.status = 'In-Progress'
    obj.save()
    _sync_overview_status(obj, rt)

    _create_notification(
        recipient_role='committee',
        record_type=rt,
        record_id=obj.id,
        message=f"Coordinator reopened {rt} ({obj.id}): {reason}",
    )
    if rt != 'accident' and obj.createdByUsername:
        _create_notification(
            recipient_username=obj.createdByUsername,
            recipient_role='initiator',
            record_type=rt,
            record_id=obj.id,
            message=f"Your submission was reopened by Coordinator for correction: {reason}",
        )
    _log_audit(rt, obj.id, 'RECORD_REOPENED', auth, {'reason': reason})
    return JsonResponse({"success": True, "data": {"status": obj.status, "reviewStatus": obj.reviewStatus}})


@csrf_exempt
@require_http_methods(["POST"])
def record_close(request, record_type, record_id):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if auth.role != 'coordinator' and not auth.is_superuser:
        return JsonResponse({"success": False, "error": "Only the Safety Coordinator can close safety records."}, status=403)

    try:
        rt, obj = _get_record_by_type(record_type, record_id)
    except Exception:
        return JsonResponse({"success": False, "error": "Record not found"}, status=404)

    data = parse_json_body(request)
    override_reason = (data.get('overrideReason') or '').strip()
    summary = compute_committee_summary(rt, obj.id)

    if summary['outcome'] != 'Approved' and not override_reason:
        return JsonResponse(
            {
                "success": False,
                "error": "Cannot bypass mandatory committee approval. Committee approval is required, or specify an exception overrideReason.",
            },
            status=400,
        )

    obj.status = 'Closed'
    obj.closingDate = data.get('closingDate') or datetime.utcnow().strftime('%d-%b-%y')
    obj.save()
    _sync_overview_status(obj, rt)

    _log_audit(
        rt,
        obj.id,
        'RECORD_CLOSED',
        auth,
        {
            'closingDate': obj.closingDate,
            'committeeOutcome': summary['outcome'],
            'overrideReason': override_reason,
        },
    )
    if rt != 'accident' and obj.createdByUsername:
        _create_notification(
            recipient_username=obj.createdByUsername,
            recipient_role='initiator',
            record_type=rt,
            record_id=obj.id,
            message=f"Your safety report has been closed by Coordinator on {obj.closingDate}.",
        )
    return JsonResponse({"success": True, "data": {"status": obj.status, "closingDate": obj.closingDate}})


@require_http_methods(["GET"])
def audit_logs_list(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    if auth.role != 'coordinator' and not auth.is_superuser:
        return JsonResponse({"success": False, "error": "Only the Safety Coordinator can view full audit logs."}, status=403)

    qs = SafetyAuditLog.objects.all()
    if request.GET.get('recordType'):
        qs = qs.filter(recordType=request.GET['recordType'])
    if request.GET.get('recordId'):
        qs = qs.filter(recordId=request.GET['recordId'])
    qs = qs[:200]
    return JsonResponse({"success": True, "data": [serialize_audit_log(l) for l in qs]})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def notifications_list_ack(request):
    auth = get_request_auth(request)
    denied = _deny_no_access(auth)
    if denied:
        return denied

    qs = SafetyNotification.objects.filter(
        Q(recipientUsername=auth.username) | Q(recipientRole=auth.role)
    )

    if request.method == "GET":
        return JsonResponse({
            "success": True,
            "data": [serialize_notification(n) for n in qs[:50]],
        })

    data = parse_json_body(request)
    if data.get('markAll'):
        qs.update(isRead=True)
    elif data.get('id'):
        qs.filter(id=data['id']).update(isRead=True)

    return JsonResponse({"success": True})
