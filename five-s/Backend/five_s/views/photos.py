from django.http import HttpResponse
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import normalize_factory_code
from five_s.models.photo import Photo
from five_s.permissions import HasAnyFiveSRole, require_scope
from five_s.services.photos import create_photo_upload
from five_s.services.storage import get_storage_backend
from five_s.services.visibility import can_view_photo


class PhotoSerializer(serializers.ModelSerializer):
    zone = serializers.CharField(source='zone.code', read_only=True)
    url = serializers.SerializerMethodField()

    class Meta:
        model = Photo
        fields = [
            'id',
            'kind',
            'zone',
            'shift',
            'content_type',
            'size_bytes',
            'uploader_username',
            'created_at',
            'display_timestamp',
            'consumed_at',
            'url',
        ]

    def get_url(self, obj: Photo) -> str:
        return f'/api/v1/five-s/photos/{obj.id}/'


class PhotoUploadView(APIView):
    permission_classes = [HasAnyFiveSRole]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        zone_raw = request.data.get('zone', '')
        shift = str(request.data.get('shift', '')).strip().upper()
        kind = request.data.get('kind', '')
        uploaded_file = request.FILES.get('file')

        norm_zone = normalize_factory_code(zone_raw)
        if not norm_zone:
            return Response({'zone': 'Zone is required.'}, status=status.HTTP_400_BAD_REQUEST)
        require_scope(request.user, norm_zone, shift or None)

        photo = create_photo_upload(
            uploaded_file=uploaded_file,
            kind=kind,
            zone_code=norm_zone,
            shift=shift,
            user=request.user,
        )
        return Response(PhotoSerializer(photo).data, status=status.HTTP_201_CREATED)


class PhotoDownloadView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request, photo_id):
        try:
            photo = Photo.objects.select_related('zone').get(id=photo_id)
        except Photo.DoesNotExist:
            return Response({'detail': 'Photo not found.'}, status=status.HTTP_404_NOT_FOUND)

        if not can_view_photo(request.user, photo):
            raise PermissionDenied('You do not have permission to view this photo.')
        storage = get_storage_backend()
        data = storage.get_object_bytes(photo.object_key)
        response = HttpResponse(data, content_type=photo.content_type)
        response['Content-Disposition'] = f'inline; filename="{photo.id}"'
        response['Cache-Control'] = 'private, max-age=300'
        return response
