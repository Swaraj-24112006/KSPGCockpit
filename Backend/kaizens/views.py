"""
Kaizen Views — CRUD, Drafts, Submission, Evidence, Cost Savings
"""

from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from django.db import transaction
from django.db.models import Sum, Q
from django.shortcuts import get_object_or_404
import os

from kaizens.models import Kaizen, KaizenBenefit, KaizenEvidence, KaizenCostSaving
from audit.models import create_audit_log
from core.ratelimit import get_client_ip
from kaizens.serializers import (
    KaizenListSerializer,
    KaizenDetailSerializer,
    KaizenSubmitSerializer,
    KaizenEvidenceSerializer,
    KaizenCostSavingSerializer,
    KaizenCostSavingUpdateSerializer,
)
from kaizens.filters import KaizenFilter
from kaizens.validators import validate_kaizen_for_submission
from accounts.permissions import IsOwnerOrAdmin, IsReviewer, IsAdmin
from core.exceptions import InvalidWorkflowTransition, KaizenAPIException
from core.rbac import (
    require_role,
    IsCommitteeOrAbove,
    IsCoordinatorOrAdmin,
    IsOwnerOrCommitteeOrAbove,
    get_role_category,
    PERM_KAIZEN_DELETE_DRAFT,
    ROLE_INITIATOR,
    ROLE_COMMITTEE,
    ROLE_COORDINATOR,
    ROLE_ADMIN,
    ROLE_SUPERADMIN,
)

from rest_framework.pagination import PageNumberPagination
import logging

logger = logging.getLogger('kaizen')

CLOSED_KAIZEN_STATUSES = ('approved', 'good_point', 'closed')
ADMIN_KAIZEN_ROLES = (ROLE_COORDINATOR, ROLE_ADMIN, ROLE_SUPERADMIN)
REVIEWER_OR_ABOVE_ROLES = (ROLE_COMMITTEE, ROLE_COORDINATOR, ROLE_ADMIN, ROLE_SUPERADMIN)


def ensure_kaizen_view_permission(user, kaizen: Kaizen) -> None:
    """
    Enforce object-level read access for Kaizen records:
      - Drafts: strictly owner-only (or Coordinator/Admin/SuperAdmin).
        Never visible to other operators or Committee reviewers.
      - Open / In-Progress / Rework / Rejected forms: owner OR Committee/Coordinator/Admin/SuperAdmin.
      - Closed / Approved / Good Point forms: visible to authenticated users (for dashboard inspect).
    """
    if not user or not user.is_authenticated:
        raise KaizenAPIException(
            message='Authentication required to access Kaizen records.',
            code='AUTHENTICATION_REQUIRED',
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    role = get_role_category(user, module_code='kaizen')
    is_owner = (kaizen.created_by_id == user.id)

    if kaizen.status == 'draft':
        if not is_owner and role not in ADMIN_KAIZEN_ROLES:
            raise KaizenAPIException(
                message='Access denied. You can only view your own Kaizen drafts.',
                code='PERMISSION_DENIED',
                status_code=status.HTTP_403_FORBIDDEN,
            )
        return

    if kaizen.status in CLOSED_KAIZEN_STATUSES:
        return

    if not is_owner and role not in REVIEWER_OR_ABOVE_ROLES:
        raise KaizenAPIException(
            message='Access denied. You do not have permission to view another operator\'s open Kaizen form.',
            code='PERMISSION_DENIED',
            status_code=status.HTTP_403_FORBIDDEN,
        )


def ensure_kaizen_modify_permission(user, kaizen: Kaizen) -> None:
    """
    Enforce object-level write/upload access for Kaizen records and attachments.
    """
    if not user or not user.is_authenticated:
        raise KaizenAPIException(
            message='Authentication required to modify Kaizen records.',
            code='AUTHENTICATION_REQUIRED',
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    role = get_role_category(user, module_code='kaizen')
    is_owner = (kaizen.created_by_id == user.id)

    if kaizen.status == 'draft':
        if not is_owner and role not in ADMIN_KAIZEN_ROLES:
            raise KaizenAPIException(
                message='Access denied. You can only modify your own Kaizen drafts.',
                code='PERMISSION_DENIED',
                status_code=status.HTTP_403_FORBIDDEN,
            )
        return

    if role in REVIEWER_OR_ABOVE_ROLES:
        return

    if not (is_owner and getattr(kaizen, 'is_editable', False)):
        raise KaizenAPIException(
            message='Access denied. You do not have permission to modify this Kaizen.',
            code='PERMISSION_DENIED',
            status_code=status.HTTP_403_FORBIDDEN,
        )


class KaizenPagination(PageNumberPagination):
    """
    Custom pagination class for Kaizen list view.
    Defaults to unpaginated (returns all records) when '?page=' query parameter is omitted,
    enabling committee review boards, spreadsheets, and dashboards to display all records.
    Explicitly paginates if ?page=N is specified.
    Supports ?page_size=all / ?all=true / ?pagination=false to disable pagination explicitly.
    """
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 10000

    def paginate_queryset(self, queryset, request, view=None):
        page_size = request.query_params.get(self.page_size_query_param)
        if (
            page_size in ('all', '0', '-1')
            or request.query_params.get('all') == 'true'
            or request.query_params.get('pagination') == 'false'
            or 'page' not in request.query_params
        ):
            return None
        return super().paginate_queryset(queryset, request, view)



class KaizenViewSet(viewsets.ModelViewSet):
    """
    Main Kaizen CRUD ViewSet.

    Endpoints:
        GET    /api/v1/kaizens/              — List all Kaizens (filtered, unpaginated by default, sorted)
        POST   /api/v1/kaizens/              — Create a new Kaizen / Save Draft
        GET    /api/v1/kaizens/<id>/          — Get Kaizen detail
        PUT    /api/v1/kaizens/<id>/          — Update Kaizen (drafts/rework or committee review)
        PATCH  /api/v1/kaizens/<id>/          — Partial update
        DELETE /api/v1/kaizens/<id>/          — Delete (drafts only)
        POST   /api/v1/kaizens/<id>/submit/   — Submit draft for review (strict validation)
        GET    /api/v1/kaizens/drafts/         — Current user's drafts
        GET    /api/v1/kaizens/my-kaizens/     — Current user's Kaizens
    """
    permission_classes = [AllowAny]
    pagination_class = KaizenPagination
    filterset_class = KaizenFilter
    search_fields = ['title', 'problem_before', 'counter_measure_after', 'idea_by', 'area']
    ordering_fields = [
        'sr_no', 'title', 'suggestion_date', 'cost_save', 'status',
        'created_at', 'implementation_date', 'area', 'mini_factory',
    ]
    ordering = ['-created_at']

    def get_permissions(self):
        """
        RBAC enforcement per action:
        - update / partial_update : IsOwnerOrCommitteeOrAbove (draft owner or coordinator/admin, or committee+ for non-drafts)
        - destroy                 : AllowAny (view logic performs strict auth, RBAC & ownership check)
        - list / retrieve / create / submit : AllowAny (view logic enforces strict auth & ownership checks)
        """
        if self.action in ('update', 'partial_update'):
            return [IsOwnerOrCommitteeOrAbove()]
        return [AllowAny()]

    def get_queryset(self):
        qs = Kaizen.objects.select_related(
            'created_by', 'assigned_reviewer', 'benefits'
        ).prefetch_related('evidence_files').all()
        if self.action == 'list':
            # Drafts are strictly private — never exposed in the shared Kaizen list endpoint.
            qs = qs.exclude(status='draft')
            user = getattr(self.request, 'user', None)
            if user and user.is_authenticated:
                role = get_role_category(user, module_code='kaizen')
                if role == ROLE_INITIATOR:
                    # Operators may see their own submitted/workflow forms plus closed plant forms.
                    qs = qs.filter(
                        Q(created_by=user) | Q(status__in=CLOSED_KAIZEN_STATUSES)
                    )
        return qs

    def get_serializer_class(self):
        if self.action == 'list':
            return KaizenListSerializer
        return KaizenDetailSerializer

    def perform_create(self, serializer):
        """Auto-generate sr_no, assign created_by, and timestamp submission if submitted."""
        user = self.request.user
        if not user or not user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required to create or save Kaizen records.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )

        role = get_role_category(user, module_code='kaizen')
        target_status = str(self.request.data.get('status', 'draft')).lower().strip()
        if role == ROLE_INITIATOR and target_status not in ('draft', 'submitted'):
            raise KaizenAPIException(
                message='Access denied. Initiators can only save drafts or submit forms for review.',
                code='PERMISSION_DENIED',
                status_code=status.HTTP_403_FORBIDDEN,
            )

        submitted_at = timezone.now() if target_status == 'submitted' else None

        # Check for photo files in request.FILES if sent as multipart/form-data
        extra_fields = {}
        if 'photo_before' in self.request.FILES:
            extra_fields['photo_before'] = self.request.FILES['photo_before']
        elif 'image_before' in self.request.FILES:
            extra_fields['photo_before'] = self.request.FILES['image_before']

        if 'photo_after' in self.request.FILES:
            extra_fields['photo_after'] = self.request.FILES['photo_after']
        elif 'image_after' in self.request.FILES:
            extra_fields['photo_after'] = self.request.FILES['image_after']

        instance = serializer.save(
            created_by=user,
            sr_no=Kaizen.generate_sr_no(),
            status=target_status,
            submitted_at=submitted_at,
            **extra_fields,
        )

        # If submitted on creation, validate all compulsory fields
        if target_status == 'submitted':
            errors = validate_kaizen_for_submission(instance)
            if errors:
                # Revert to draft if compulsory fields are missing
                instance.status = 'draft'
                instance.submitted_at = None
                instance.save(update_fields=['status', 'submitted_at'])
                raise KaizenAPIException(
                    message='Kaizen is incomplete. All compulsory fields must be filled before submission.',
                    code='INCOMPLETE_SUBMISSION',
                    status_code=422,
                    details=errors,
                )
            else:
                from workflow.models import WorkflowHistory
                WorkflowHistory.objects.create(
                    kaizen=instance,
                    action='submitted',
                    from_status='draft',
                    to_status='submitted',
                    performed_by=user,
                    remarks='Kaizen submitted for review on creation.',
                )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        is_draft = serializer.instance.status == 'draft'
        return Response({
            'success': True,
            'message': 'Kaizen draft saved successfully.' if is_draft else 'Kaizen created successfully.',
            'data': serializer.data,
        }, status=status.HTTP_201_CREATED)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        ensure_kaizen_view_permission(request.user, instance)
        serializer = self.get_serializer(instance)
        return Response({'success': True, 'data': serializer.data})

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        previous_status = instance.status
        previous_classification = instance.classification

        user = request.user
        user_role = get_role_category(user, module_code='kaizen') if (user and user.is_authenticated) else ROLE_INITIATOR

        # Classification check — committee review
        new_classification = request.data.get('classification')
        if new_classification and new_classification != previous_classification:
            if user_role not in REVIEWER_OR_ABOVE_ROLES:
                raise KaizenAPIException(
                    message='Access denied. Only committee members, coordinators, or admins can classify Kaizens.',
                    code='PERMISSION_DENIED',
                    status_code=status.HTTP_403_FORBIDDEN,
                )

        # Status transition check — prevent initiators from elevating status via PATCH/PUT
        new_status = request.data.get('status')
        if new_status is not None and str(new_status).lower().strip() != previous_status:
            normalized_new_status = str(new_status).lower().strip()
            if user_role not in REVIEWER_OR_ABOVE_ROLES:
                if not (previous_status == 'draft' and normalized_new_status == 'draft'):
                    raise KaizenAPIException(
                        message='Access denied. Use the submit action to submit a draft, or committee review to update workflow status.',
                        code='PERMISSION_DENIED',
                        status_code=status.HTTP_403_FORBIDDEN,
                    )

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        updated_instance = serializer.save()

        # Check for photo files in request.FILES if sent via multipart/form-data during update
        updated_photos = []
        if 'photo_before' in request.FILES:
            updated_instance.photo_before = request.FILES['photo_before']
            updated_photos.append('photo_before')
        elif 'image_before' in request.FILES:
            updated_instance.photo_before = request.FILES['image_before']
            updated_photos.append('photo_before')

        if 'photo_after' in request.FILES:
            updated_instance.photo_after = request.FILES['photo_after']
            updated_photos.append('photo_after')
        elif 'image_after' in request.FILES:
            updated_instance.photo_after = request.FILES['image_after']
            updated_photos.append('photo_after')

        if updated_photos:
            updated_instance.save(update_fields=updated_photos)
            # Re-serialize to include newly updated photo URLs
            serializer = self.get_serializer(updated_instance)

        # If status changed via review, record in audit
        if new_status and str(new_status).lower().strip() != previous_status:
            from audit.models import AuditLog
            AuditLog.objects.create(
                action=updated_instance.status,
                previous_value={'status': previous_status},
                new_value={'status': updated_instance.status},
                kaizen=updated_instance,
                user=user if (user and user.is_authenticated) else None,
                remarks=request.data.get('remark', f'Status updated to {updated_instance.status} by committee.'),
            )

        return Response({
            'success': True,
            'message': 'Kaizen draft updated successfully.' if updated_instance.status == 'draft' else 'Kaizen updated successfully.',
            'data': serializer.data,
        })

    def destroy(self, request, *args, **kwargs):
        """
        DELETE /api/v1/kaizens/<id>/
        Secure Draft Deletion Pipeline:
        1. Auth, Ownership & RBAC check BEFORE leaking object state.
           - Initiator: Can only delete their own draft (created_by == request.user).
           - Coordinator / Admin / SuperAdmin: Can delete drafts across their administrative scope.
        2. Draft status verification (status == 'draft'). Rejects non-drafts with 409 Conflict.
        3. Backend atomic database transaction with immutable audit trail logging.
        """
        instance = self.get_object()

        # 1. Authentication, RBAC & Ownership Validation
        if not request.user or not request.user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required to delete Kaizen drafts.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )

        user_role = get_role_category(request.user, module_code='kaizen')
        is_owner = (instance.created_by_id == request.user.id)
        is_admin_or_coordinator = user_role in ADMIN_KAIZEN_ROLES

        if not is_owner and not is_admin_or_coordinator:
            logger.warning(
                f"Unauthorized draft deletion attempt: user={request.user.username} (role={user_role}) "
                f"attempted to delete kaizen {instance.sr_no} owned by {instance.created_by.username if instance.created_by else 'None'}"
            )
            raise KaizenAPIException(
                message='Access denied. You do not have permission to delete this Kaizen.',
                code='PERMISSION_DENIED',
                status_code=status.HTTP_403_FORBIDDEN,
            )

        # 2. State Check: Only drafts can be deleted
        if instance.status != 'draft':
            raise KaizenAPIException(
                message=f'Cannot delete Kaizen with status "{instance.get_status_display()}". Only draft Kaizens can be deleted.',
                code='INVALID_DRAFT_STATE',
                status_code=status.HTTP_409_CONFLICT,
                details={'current_status': instance.status, 'allowed_status': 'draft'}
            )

        audit_user = request.user
        role_display = f"{request.user.username} ({user_role})"

        # 3. Atomic Deletion and Audit Trail Logging
        client_ip = get_client_ip(request)
        draft_snapshot = {
            'id': str(instance.id),
            'sr_no': instance.sr_no,
            'title': instance.title,
            'status': instance.status,
            'created_by': instance.created_by.username if instance.created_by else None,
            'area': instance.area,
            'mini_factory': instance.mini_factory,
            'suggestion_date': str(instance.suggestion_date) if instance.suggestion_date else None,
        }

        with transaction.atomic():
            # Create audit log record before deleting the model instance
            create_audit_log(
                user=audit_user,
                action='delete',
                kaizen=None,
                previous_value=draft_snapshot,
                new_value=None,
                remarks=f"Kaizen draft {instance.sr_no} ('{instance.title}') deleted by {role_display}.",
                ip_address=client_ip,
            )

            logger.info(
                f"Kaizen draft deleted: sr_no={instance.sr_no}, id={instance.id}, "
                f"deleted_by={role_display}, ip={client_ip}"
            )

            # Perform deletion
            instance.delete()

        return Response({
            'success': True,
            'message': 'Kaizen draft deleted successfully.',
        }, status=status.HTTP_200_OK)


    # -----------------------------------------------------------------------
    # Custom Actions
    # -----------------------------------------------------------------------

    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        """
        POST /api/v1/kaizens/<id>/submit/
        Submit a draft Kaizen for review with strict compulsory validation.
        """
        kaizen = self.get_object()
        user = request.user
        if not user or not user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required to submit a Kaizen.',
                code='AUTHENTICATION_REQUIRED',
                status_code=401,
            )

        user_role = get_role_category(user, module_code='kaizen')
        if kaizen.created_by_id != user.id and user_role not in ADMIN_KAIZEN_ROLES:
            raise KaizenAPIException(
                message='You do not have permission to submit this draft.',
                code='PERMISSION_DENIED',
                status_code=403,
            )

        if kaizen.status not in ('draft', 'rework'):
            raise InvalidWorkflowTransition(
                message=f'Cannot submit a Kaizen with status "{kaizen.get_status_display()}".',
                details={'current_status': kaizen.status, 'allowed_from': ['draft', 'rework']},
            )

        # Strict validation of all compulsory fields
        errors = validate_kaizen_for_submission(kaizen)
        if errors:
            raise KaizenAPIException(
                message='Kaizen is incomplete. All compulsory fields must be filled before submission.',
                code='INCOMPLETE_SUBMISSION',
                status_code=422,
                details=errors,
            )

        previous_status = kaizen.status
        kaizen.status = 'submitted'
        kaizen.submitted_at = timezone.now()
        kaizen.save(update_fields=['status', 'submitted_at', 'updated_at'])

        # Create workflow history
        from workflow.models import WorkflowHistory
        WorkflowHistory.objects.create(
            kaizen=kaizen,
            action='submitted',
            from_status=previous_status,
            to_status='submitted',
            performed_by=user,
            remarks='Kaizen submitted for review.',
        )

        return Response({
            'success': True,
            'message': 'Kaizen submitted for review successfully.',
            'data': KaizenDetailSerializer(kaizen, context={'request': request}).data,
        })

    @action(detail=False, methods=['get'])
    def drafts(self, request):
        """GET /api/v1/kaizens/drafts/ — Strictly current user's draft Kaizens."""
        user = request.user
        if not user or not user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required to access drafts.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )

        queryset = self.get_queryset().filter(
            created_by=user,
            status='draft',
        ).order_by('-updated_at', '-created_at')
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='my-kaizens')
    def my_kaizens(self, request):
        """GET /api/v1/kaizens/my-kaizens/ — Current user's submitted Kaizen forms (excluding drafts)."""
        user = request.user
        if not user or not user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required to view your submitted Kaizen forms.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )

        queryset = self.get_queryset().filter(
            created_by=user
        ).exclude(status='draft').order_by('-submitted_at', '-created_at')
        queryset = self.filter_queryset(queryset)
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = KaizenListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'])
    def assigned(self, request):
        """GET /api/v1/kaizens/assigned/ — Kaizens assigned to current user for review."""
        if not request.user or not request.user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        queryset = self.get_queryset().filter(
            assigned_reviewer=request.user,
            status__in=['submitted', 'pending'],
        )
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'])
    def pending(self, request):
        """GET /api/v1/kaizens/pending/ — Pending Kaizens (initiators see only their own)."""
        if not request.user or not request.user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        queryset = self.get_queryset().filter(status__in=['submitted', 'pending'])
        if get_role_category(request.user, module_code='kaizen') == ROLE_INITIATOR:
            queryset = queryset.filter(created_by=request.user)
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = KaizenListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'])
    def approved(self, request):
        """GET /api/v1/kaizens/approved/ — All approved Kaizens."""
        queryset = self.get_queryset().filter(status='approved')
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = KaizenListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'])
    def rejected(self, request):
        """GET /api/v1/kaizens/rejected/ — Rejected Kaizens (initiators see only their own)."""
        if not request.user or not request.user.is_authenticated:
            raise KaizenAPIException(
                message='Authentication required.',
                code='AUTHENTICATION_REQUIRED',
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        queryset = self.get_queryset().filter(status='rejected')
        if get_role_category(request.user, module_code='kaizen') == ROLE_INITIATOR:
            queryset = queryset.filter(created_by=request.user)
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = KaizenListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'])
    def closed(self, request):
        """GET /api/v1/kaizens/closed/ — All closed Kaizens."""
        queryset = self.get_queryset().filter(status='closed')
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = KaizenListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = KaizenListSerializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='by-srno/(?P<sr_no>[^/.]+)')
    def by_srno(self, request, sr_no=None):
        """GET /api/v1/kaizens/by-srno/<sr_no>/ — Get Kaizen by serial number."""
        kaizen = get_object_or_404(Kaizen, sr_no=sr_no)
        ensure_kaizen_view_permission(request.user, kaizen)
        serializer = KaizenDetailSerializer(kaizen, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    @action(detail=False, methods=['get'], url_path='cost-savings')
    def cost_savings(self, request):
        """
        GET /api/v1/kaizens/cost-savings/
        Aggregated cost savings report with breakdowns.
        """
        kaizens = Kaizen.objects.filter(status__in=['approved', 'good_point', 'closed'])

        # Total savings
        total = kaizens.aggregate(total=Sum('cost_save'))['total'] or 0

        # By month
        by_month = list(
            kaizens.values('month').annotate(
                total_savings=Sum('cost_save')
            ).order_by('month')
        )

        # By area
        by_area = list(
            kaizens.values('area').annotate(
                total_savings=Sum('cost_save')
            ).order_by('-total_savings')
        )

        # By mini-factory
        by_factory = list(
            kaizens.values('mini_factory').annotate(
                total_savings=Sum('cost_save')
            ).order_by('-total_savings')
        )

        # By employee (idea_by)
        by_employee = list(
            kaizens.values('idea_by').annotate(
                total_savings=Sum('cost_save')
            ).order_by('-total_savings')[:20]
        )

        return Response({
            'success': True,
            'data': {
                'total_savings_inr': float(total),
                'by_month': by_month,
                'by_area': by_area,
                'by_mini_factory': by_factory,
                'by_employee': by_employee,
            }
        })


from core.ratelimit import FileUploadRateThrottle


class KaizenEvidenceViewSet(viewsets.ModelViewSet):
    """
    Evidence upload/management for a specific Kaizen.
    POST /api/v1/kaizens/<kaizen_id>/evidence/ — Upload evidence
    GET  /api/v1/kaizens/<kaizen_id>/evidence/ — List evidence
    DELETE /api/v1/kaizens/<kaizen_id>/evidence/<id>/ — Delete evidence
    """
    serializer_class = KaizenEvidenceSerializer
    permission_classes = [AllowAny]
    throttle_classes = [FileUploadRateThrottle]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        return KaizenEvidence.objects.filter(
            kaizen_id=self.kwargs['kaizen_pk']
        ).select_related('uploaded_by')

    def create(self, request, kaizen_pk=None):
        kaizen = get_object_or_404(Kaizen, pk=kaizen_pk)
        ensure_kaizen_modify_permission(request.user, kaizen)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Validate file
        file = request.FILES.get('file')
        if file:
            if file.size > (10 * 1024 * 1024):  # 10MB
                raise KaizenAPIException(
                    message='File size exceeds the maximum allowed size of 10MB.',
                    code='FILE_TOO_LARGE',
                    status_code=400,
                )

            if file.content_type not in ['image/jpeg', 'image/png', 'image/webp', 'image/gif']:
                raise KaizenAPIException(
                    message='Only JPEG, PNG, WebP, and GIF images are allowed.',
                    code='INVALID_FILE_TYPE',
                    status_code=400,
                )

        user = request.user if request.user and request.user.is_authenticated else None
        evidence = serializer.save(
            kaizen=kaizen,
            uploaded_by=user,
            original_filename=file.name if file else '',
            file_size=file.size if file else 0,
        )

        if evidence.file and hasattr(evidence.file, 'path') and os.path.exists(evidence.file.path):
            try:
                from core.minio_utils import upload_file_to_minio
                upload_file_to_minio(
                    object_name=evidence.file.name,
                    file_path_or_data=evidence.file.path,
                    content_type=getattr(file, 'content_type', 'image/jpeg') if file else 'image/jpeg',
                )
            except Exception as exc:
                logger.warning(f"MinIO evidence sync failed: {exc}")

        return Response({
            'success': True,
            'message': 'Evidence uploaded successfully.',
            'data': serializer.data,
        }, status=status.HTTP_201_CREATED)

    def list(self, request, kaizen_pk=None):
        kaizen = get_object_or_404(Kaizen, pk=kaizen_pk)
        ensure_kaizen_view_permission(request.user, kaizen)
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={'request': request})
        return Response({'success': True, 'data': serializer.data})

    def destroy(self, request, kaizen_pk=None, pk=None):
        evidence = self.get_object()
        ensure_kaizen_modify_permission(request.user, evidence.kaizen)

        user_role = get_role_category(request.user, module_code='kaizen')
        # Only evidence uploader, kaizen creator, or coordinator/admin/superadmin can delete
        if (
            evidence.uploaded_by_id != request.user.id and
            evidence.kaizen.created_by_id != request.user.id and
            user_role not in ADMIN_KAIZEN_ROLES
        ):
            raise KaizenAPIException(
                message='You do not have permission to delete this evidence.',
                code='PERMISSION_DENIED',
                status_code=403,
            )

        # Delete the file from MinIO and storage
        if evidence.file:
            try:
                from core.minio_utils import delete_object
                delete_object(evidence.file.name)
            except Exception:
                pass
            evidence.file.delete(save=False)
        evidence.delete()

        return Response({
            'success': True,
            'message': 'Evidence deleted successfully.',
        })
