"""
Serialization helpers matching the React TypeScript types plus role-aware redaction
and committee review aggregation.
"""

from safety.models import SafetyCommitteePolicy, SafetyCommitteeReview


def get_or_create_committee_policy():
    policy, _ = SafetyCommitteePolicy.objects.get_or_create(
        key='default',
        defaults={
            'quorumCount': 2,
            'approvalRule': 'majority',
            'decisionVisibility': 'after_vote',
            'eligibleReviewers': [],
        }
    )
    return policy


def compute_committee_summary(record_type: str, record_id: str, viewer_role: str = 'coordinator', viewer_username: str = '', assigned_reviewers=None):
    policy = get_or_create_committee_policy()
    reviews = list(
        SafetyCommitteeReview.objects.filter(recordType=record_type, recordId=record_id).order_by('decidedAt')
    )
    approve_count = sum(1 for r in reviews if r.decision == 'Approve')
    reject_count = sum(1 for r in reviews if r.decision == 'Reject')
    clarify_count = sum(1 for r in reviews if r.decision == 'Request Clarification')
    changes_count = sum(1 for r in reviews if r.decision == 'Recommend Changes')
    total_votes = len(reviews)

    required_quorum = max(1, int(policy.quorumCount or 1))
    rule = policy.approvalRule or 'majority'

    if clarify_count > 0:
        outcome = 'Clarification Requested'
    elif changes_count > 0:
        outcome = 'Changes Recommended'
    elif rule == 'any_one':
        if approve_count >= 1:
            outcome = 'Approved'
        elif reject_count >= required_quorum:
            outcome = 'Rejected'
        else:
            outcome = 'Pending Committee Review'
    elif rule == 'unanimous':
        if reject_count >= 1:
            outcome = 'Rejected'
        elif approve_count >= required_quorum:
            outcome = 'Approved'
        else:
            outcome = 'Pending Committee Review'
    else:  # majority
        majority_threshold = (required_quorum // 2) + 1
        if approve_count >= majority_threshold and total_votes >= required_quorum and approve_count > reject_count:
            outcome = 'Approved'
        elif reject_count >= majority_threshold and total_votes >= required_quorum and reject_count >= approve_count:
            outcome = 'Rejected'
        else:
            outcome = 'Pending Committee Review'

    my_review_obj = next((r for r in reviews if viewer_username and r.reviewerUsername == viewer_username), None)

    can_see_peers = True
    if viewer_role == 'committee' and policy.decisionVisibility == 'after_vote' and my_review_obj is None:
        can_see_peers = False

    visible_reviews = []
    if can_see_peers:
        visible_reviews = [serialize_committee_review(r) for r in reviews]
    elif my_review_obj is not None:
        visible_reviews = [serialize_committee_review(my_review_obj)]

    return {
        "policy": {
            "quorumCount": required_quorum,
            "approvalRule": rule,
            "decisionVisibility": policy.decisionVisibility,
        },
        "assignedReviewers": assigned_reviewers or [],
        "totalVotes": total_votes,
        "approveCount": approve_count,
        "rejectCount": reject_count,
        "clarificationCount": clarify_count,
        "changesCount": changes_count,
        "requiredQuorum": required_quorum,
        "outcome": outcome,
        "canSeePeerDecisions": can_see_peers,
        "myDecision": serialize_committee_review(my_review_obj) if my_review_obj else None,
        "reviews": visible_reviews,
    }


def serialize_committee_policy(policy: SafetyCommitteePolicy):
    return {
        "key": policy.key,
        "quorumCount": policy.quorumCount,
        "approvalRule": policy.approvalRule,
        "decisionVisibility": policy.decisionVisibility,
        "eligibleReviewers": policy.eligibleReviewers or [],
        "updatedBy": policy.updatedBy or "",
        "updatedAt": policy.updatedAt.isoformat() if policy.updatedAt else "",
    }


def serialize_committee_review(rev: SafetyCommitteeReview):
    return {
        "id": rev.id,
        "recordType": rev.recordType,
        "recordId": rev.recordId,
        "reviewerUsername": rev.reviewerUsername,
        "reviewerName": rev.reviewerName or rev.reviewerUsername,
        "decision": rev.decision,
        "remarks": rev.remarks or "",
        "decidedAt": rev.decidedAt.isoformat() if hasattr(rev.decidedAt, 'isoformat') else str(rev.decidedAt),
    }


def serialize_audit_log(log):
    return {
        "id": log.id,
        "recordType": log.recordType,
        "recordId": log.recordId,
        "action": log.action,
        "actorUsername": log.actorUsername,
        "actorRole": log.actorRole,
        "details": log.details or {},
        "timestamp": log.timestamp.isoformat() if hasattr(log.timestamp, 'isoformat') else str(log.timestamp),
    }


def serialize_notification(notif):
    return {
        "id": notif.id,
        "recipientUsername": notif.recipientUsername,
        "recipientRole": notif.recipientRole,
        "recordType": notif.recordType,
        "recordId": notif.recordId,
        "message": notif.message,
        "isRead": notif.isRead,
        "createdAt": notif.createdAt.isoformat() if hasattr(notif.createdAt, 'isoformat') else str(notif.createdAt),
    }


def serialize_safety_incident(item, viewer_role='coordinator'):
    immediate_action = item.immediateAction
    description = item.description
    if viewer_role == 'committee' and item.type == 'Minor Injury':
        immediate_action = "Medical clinical details restricted to Medical Officer & Coordinator"
    return {
        "id": item.id,
        "incidentDate": item.incidentDate,
        "type": item.type,
        "area": item.area,
        "description": description,
        "reportedBy": item.reportedBy,
        "immediateAction": immediate_action,
        "status": item.status,
        "targetDate": item.targetDate,
        "closedDate": item.closedDate,
        "createdAt": item.createdAt.isoformat() if hasattr(item.createdAt, 'isoformat') else str(item.createdAt),
    }


def serialize_safety_observation(item, viewer_role='coordinator', viewer_username=''):
    sr_no_val = item.srNo
    try:
        sr_no_val = int(item.srNo)
    except (ValueError, TypeError):
        pass

    delta_time = item.deltaTimeToClosure
    try:
        if delta_time != "" and delta_time is not None:
            delta_time = int(delta_time)
    except (ValueError, TypeError):
        pass

    summary = compute_committee_summary(
        'observation', item.id, viewer_role=viewer_role, viewer_username=viewer_username, assigned_reviewers=item.assignedReviewers
    )

    return {
        "id": item.id,
        "srNo": sr_no_val,
        "date": item.date,
        "shift": item.shift,
        "raisedBy": item.raisedBy,
        "minifactory": item.minifactory,
        "line": item.line,
        "station": item.station,
        "legend": item.legend,
        "beforeCondition": item.beforeCondition,
        "photoBefore": item.photoBefore or "",
        "photoAfter": item.photoAfter or "",
        "category": item.category if item.category else None,
        "ica": item.ica or "",
        "targetDate": item.targetDate or "",
        "icaStatus": item.icaStatus or "Open",
        "why1": item.why1 or "",
        "why2": item.why2 or "",
        "why3": item.why3 or "",
        "why4": item.why4 or "",
        "why5": item.why5 or "",
        "rootCause": item.rootCause or "",
        "pca": item.pca or "",
        "responsibility": item.responsibility or "",
        "dueDate": item.dueDate or "",
        "closingDate": item.closingDate or "",
        "deltaTimeToClosure": delta_time,
        "status": item.status,
        "horizontalDeploymentArea": item.horizontalDeploymentArea or "",
        "horizontalDeploymentStatus": item.horizontalDeploymentStatus or "Open",
        "coordinatorName": item.coordinatorName or "",
        "createdById": item.createdById or "",
        "createdByUsername": item.createdByUsername or "",
        "isRestricted": bool(item.isRestricted),
        "reviewStatus": item.reviewStatus or "Pending Committee Review",
        "submittedAt": item.submittedAt or "",
        "clarificationRequestNote": item.clarificationRequestNote or "",
        "clarificationRequestedBy": item.clarificationRequestedBy or "",
        "clarificationRequestedAt": item.clarificationRequestedAt or "",
        "clarificationResponse": item.clarificationResponse or "",
        "clarificationEvidence": item.clarificationEvidence or "",
        "clarificationRespondedAt": item.clarificationRespondedAt or "",
        "assignedReviewers": item.assignedReviewers or [],
        "reopenReason": item.reopenReason or "",
        "reopenedAt": item.reopenedAt or "",
        "reopenedBy": item.reopenedBy or "",
        "committeeSummary": summary,
        "createdAt": item.createdAt.isoformat() if hasattr(item.createdAt, 'isoformat') else str(item.createdAt),
    }


def serialize_near_miss(item, viewer_role='coordinator', viewer_username=''):
    sr_no_val = item.srNo
    try:
        sr_no_val = int(item.srNo)
    except (ValueError, TypeError):
        pass

    summary = compute_committee_summary(
        'nearmiss', item.id, viewer_role=viewer_role, viewer_username=viewer_username, assigned_reviewers=item.assignedReviewers
    )

    return {
        "id": item.id,
        "srNo": sr_no_val,
        "incidentDate": item.incidentDate,
        "incidentTime": item.incidentTime,
        "incidentType": item.incidentType,
        "deptPlant": item.deptPlant,
        "incidentReportedBy": item.incidentReportedBy,
        "personInvolvedName": item.personInvolvedName or "",
        "ticketNo": item.ticketNo or "",
        "exactLocation": item.exactLocation,
        "briefDescription": item.briefDescription,
        "photoEvidence": item.photoEvidence or "",
        "photoBefore": item.photoBefore or item.photoEvidence or "",
        "photoAfter": item.photoAfter or "",
        "causeOfIncident": item.causeOfIncident or "",
        "correctiveActionRecommended": item.correctiveActionRecommended or "",
        "actionTargetDate": item.actionTargetDate or "",
        "respForAction": item.respForAction or "",
        "correctiveActionTaken": item.correctiveActionTaken or "",
        "horizontalDeploymentIdentify": item.horizontalDeploymentIdentify or "NA",
        "closingDate": item.closingDate or "",
        "status": item.status,
        "coordinatorName": item.coordinatorName or "",
        "createdById": item.createdById or "",
        "createdByUsername": item.createdByUsername or "",
        "isRestricted": bool(item.isRestricted),
        "reviewStatus": item.reviewStatus or "Pending Committee Review",
        "submittedAt": item.submittedAt or "",
        "clarificationRequestNote": item.clarificationRequestNote or "",
        "clarificationRequestedBy": item.clarificationRequestedBy or "",
        "clarificationRequestedAt": item.clarificationRequestedAt or "",
        "clarificationResponse": item.clarificationResponse or "",
        "clarificationEvidence": item.clarificationEvidence or "",
        "clarificationRespondedAt": item.clarificationRespondedAt or "",
        "assignedReviewers": item.assignedReviewers or [],
        "reopenReason": item.reopenReason or "",
        "reopenedAt": item.reopenedAt or "",
        "reopenedBy": item.reopenedBy or "",
        "committeeSummary": summary,
        "createdAt": item.createdAt.isoformat() if hasattr(item.createdAt, 'isoformat') else str(item.createdAt),
    }


def serialize_accident_report(item, viewer_role='coordinator', viewer_username=''):
    is_committee_redacted = (viewer_role == 'committee')
    summary = compute_committee_summary(
        'accident', item.id, viewer_role=viewer_role, viewer_username=viewer_username, assigned_reviewers=item.assignedReviewers
    )

    return {
        "id": item.id,
        "recordNo": item.recordNo,
        "division": item.division,
        "accidentDate": item.accidentDate,
        "accidentRepDate": item.accidentRepDate,
        "department": item.department,
        "accidentTime": item.accidentTime,
        "leadingActivity": item.leadingActivity or [],
        "leadingActivityOther": item.leadingActivityOther or "",
        "briefDescription": item.briefDescription,
        "immediateCorrectiveActions": item.immediateCorrectiveActions,
        "nameOfInjured": "[Restricted - Medical Case]" if is_committee_redacted else item.nameOfInjured,
        "ticketNo": "[Restricted]" if is_committee_redacted else item.ticketNo,
        "divDepartment": item.divDepartment,
        "ageGender": "[Restricted]" if is_committee_redacted else item.ageGender,
        "shift": item.shift,
        "agency": item.agency,
        "exactSite": item.exactSite,
        "dutyStartTime": item.dutyStartTime,
        "resAddressInjured": "[Restricted - Clinical/PII]" if is_committee_redacted else (item.resAddressInjured or ""),
        "witnesses": item.witnesses or [],
        "managerName": item.managerName or "",
        "managerExtn": item.managerExtn or "",
        "plantHeadName": item.plantHeadName or "",
        # Safety-review necessary medical fields (visible to Committee, Medical Officer, Coordinator)
        "bodyPartInjured": item.bodyPartInjured,
        "natureOfInjury": item.natureOfInjury,
        "resumedDutyDate": item.resumedDutyDate or "",
        "mandaysLost": item.mandaysLost or 0,
        # Sensitive clinical fields (redacted for Committee reviewers)
        "treatmentGivenOHC": "[Restricted - Medical Officer & Coordinator Only]" if is_committee_redacted else item.treatmentGivenOHC,
        "injuredSentHospital": "[Restricted]" if is_committee_redacted else (item.injuredSentHospital or "Dispensary OHC only"),
        "medicalOfficerName": item.medicalOfficerName,
        "medicalOfficerSign": "" if is_committee_redacted else (item.medicalOfficerSign or ""),
        "medicalReportDate": item.medicalReportDate,
        "medicalRedacted": is_committee_redacted,
        # Coordinator Investigation Section
        "investigationDate": item.investigationDate or "",
        "ishikawaCauses": item.ishikawaCauses or {
            "ppe": [],
            "environmental": [],
            "machineEquipment": [],
            "injuredPerson": [],
            "management": [],
            "jobProcedure": []
        },
        "why1": item.why1 or "",
        "why2": item.why2 or "",
        "why3": item.why3 or "",
        "why4": item.why4 or "",
        "why5": item.why5 or "",
        "rootCauseDescription": item.rootCauseDescription or "",
        "correctiveActions": item.correctiveActions or [],
        "investigators": item.investigators or [],
        "status": item.status,
        "closingDate": item.closingDate or "",
        "coordinatorNotes": item.coordinatorNotes or "",
        "photoBefore": item.photoBefore or "",
        "photoAfter": item.photoAfter or "",
        # Governance fields
        "createdById": item.createdById or "",
        "createdByUsername": item.createdByUsername or "",
        "isRestricted": bool(item.isRestricted),
        "reviewStatus": item.reviewStatus or "Pending Committee Review",
        "medicalClarificationRequested": bool(item.medicalClarificationRequested),
        "medicalClarificationNote": "" if is_committee_redacted else (item.medicalClarificationNote or ""),
        "medicalClarificationResponse": "" if is_committee_redacted else (item.medicalClarificationResponse or ""),
        "medicalClarificationRespondedAt": "" if is_committee_redacted else (item.medicalClarificationRespondedAt or ""),
        "assignedReviewers": item.assignedReviewers or [],
        "reopenReason": item.reopenReason or "",
        "reopenedAt": item.reopenedAt or "",
        "reopenedBy": item.reopenedBy or "",
        "committeeSummary": summary,
        "createdAt": item.createdAt.isoformat() if hasattr(item.createdAt, 'isoformat') else str(item.createdAt),
    }
