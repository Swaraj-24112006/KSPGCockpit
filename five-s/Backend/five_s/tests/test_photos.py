import io
from datetime import timedelta
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.db import transaction
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.test import APITestCase

from five_s.authentication import StatelessJWTUser
from five_s.models.master import Zone
from five_s.models.photo import Photo
from five_s.services.photos import claim_photo
from five_s.tests.test_auth_rbac import make_jwt


class FakeStorageBackend:
    def __init__(self):
        self.objects: dict[str, tuple[bytes, str]] = {}

    def put_object(self, object_key: str, data: bytes, content_type: str) -> None:
        self.objects[object_key] = (data, content_type)

    def get_object_bytes(self, object_key: str) -> bytes:
        return self.objects[object_key][0]

    def delete_object(self, object_key: str) -> None:
        self.objects.pop(object_key, None)


def make_image_bytes(fmt: str = 'JPEG', size=(16, 16)) -> bytes:
    buf = io.BytesIO()
    img = Image.new('RGB', size, color=(34, 120, 200))
    img.save(buf, format=fmt)
    return buf.getvalue()


class PhotoStorageTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.fake_storage = FakeStorageBackend()

    def test_upload_validates_content_type_and_size(self):
        token = make_jwt(user_id=101, username='aud_1', role='auditor', mfs=['MF1'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage), patch(
            'five_s.views.photos.get_storage_backend', return_value=self.fake_storage
        ):
            # Spoofed extension / bad image bytes
            bad_file = SimpleUploadedFile('fake.jpg', b'not-an-image', content_type='image/jpeg')
            res_bad = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': bad_file, 'kind': 'overview', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
            self.assertEqual(res_bad.status_code, 400)

            # Unsupported image format (GIF)
            gif_file = SimpleUploadedFile('anim.gif', make_image_bytes('GIF'), content_type='image/gif')
            res_gif = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': gif_file, 'kind': 'overview', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
            self.assertEqual(res_gif.status_code, 400)

            # Oversize check
            with override_settings(FIVE_S_MAX_PHOTO_BYTES=100):
                big_file = SimpleUploadedFile('ok.jpg', make_image_bytes('JPEG'), content_type='image/jpeg')
                res_big = self.client.post(
                    '/api/v1/five-s/photos/',
                    {'file': big_file, 'kind': 'overview', 'zone': 'MF1', 'shift': 'A'},
                    format='multipart',
                )
                self.assertEqual(res_big.status_code, 400)

            # Valid WebP upload
            good_file = SimpleUploadedFile('ok.webp', make_image_bytes('WEBP'), content_type='image/webp')
            res_ok = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': good_file, 'kind': 'overview', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
            self.assertEqual(res_ok.status_code, 201)
            photo_id = res_ok.json()['id']
            self.assertEqual(len(self.fake_storage.objects), 1)

            # In-scope download succeeds
            dl_ok = self.client.get(f'/api/v1/five-s/photos/{photo_id}/')
            self.assertEqual(dl_ok.status_code, 200)
            self.assertEqual(dl_ok['Content-Type'], 'image/webp')

            # Out-of-scope download returns 403
            other_scope = make_jwt(user_id=202, username='other_user', role='auditor', mfs=['MF2'], shifts=['A'])
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {other_scope}')
            dl_forbidden = self.client.get(f'/api/v1/five-s/photos/{photo_id}/')
            self.assertEqual(dl_forbidden.status_code, 403)

            wrong_shift = make_jwt(user_id=203, username='shift_b', role='auditor', mfs=['MF1'], shifts=['B'])
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {wrong_shift}')
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{photo_id}/').status_code, 403)

    def test_photo_cannot_be_reused_or_claimed_by_another_user_and_orphan_purge(self):
        mf1 = Zone.objects.get(code='MF1')
        mf2 = Zone.objects.get(code='MF2')
        uploader = StatelessJWTUser(101, 'aud_1', 'Aud 1', 'auditor', ('MF1',), ('A',))
        intruder = StatelessJWTUser(102, 'aud_2', 'Aud 2', 'auditor', ('MF1',), ('A',))

        token = make_jwt(user_id=101, username='aud_1', role='auditor', mfs=['MF1'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            up1 = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('a.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
            photo_id = up1.json()['id']

            # Intruder cannot claim photo
            with self.assertRaises(PermissionDenied):
                with transaction.atomic():
                    claim_photo(photo_id, user=intruder, zone=mf1, expected_kind='before')

            # Wrong zone or wrong kind fails
            with self.assertRaises(ValidationError):
                with transaction.atomic():
                    claim_photo(photo_id, user=uploader, zone=mf2, expected_kind='before')
            with self.assertRaises(ValidationError):
                with transaction.atomic():
                    claim_photo(photo_id, user=uploader, zone=mf1, expected_kind='after')

            # Uploader claims once
            with transaction.atomic():
                claimed = claim_photo(photo_id, user=uploader, zone=mf1, expected_kind='before')
                self.assertIsNotNone(claimed.consumed_at)

            # Reuse fails
            with self.assertRaises(ValidationError):
                with transaction.atomic():
                    claim_photo(photo_id, user=uploader, zone=mf1, expected_kind='before')

            # Orphan purge removes only unattached >24h photos
            up_orphan = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('old.png', make_image_bytes('PNG'), content_type='image/png'), 'kind': 'overview', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
            orphan_id = up_orphan.json()['id']
            Photo.objects.filter(id=orphan_id).update(created_at=timezone.now() - timedelta(hours=25))

            call_command('purge_orphan_photos')
            self.assertFalse(Photo.objects.filter(id=orphan_id).exists())
            self.assertTrue(Photo.objects.filter(id=photo_id).exists())
            self.assertEqual(len(self.fake_storage.objects), 1)
