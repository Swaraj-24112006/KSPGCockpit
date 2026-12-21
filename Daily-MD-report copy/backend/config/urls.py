"""Standalone URL routing: Django Admin, Executive MIS API, and built SPA fallback."""
from __future__ import annotations

import mimetypes
from pathlib import Path

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404, HttpRequest, HttpResponse
from django.urls import include, path, re_path


def serve_spa(request: HttpRequest, resource: str = "") -> HttpResponse:
    """Serve built Vite assets from ../dist/ with strict traversal protection."""
    dist_dir = Path(getattr(settings, "FRONTEND_DIST_DIR", Path(settings.BASE_DIR).parent / "dist")).resolve()
    if not dist_dir.exists() or not dist_dir.is_dir():
        return HttpResponse(
            "Frontend dist/ bundle not built yet. Run `npm run build` in repo root "
            "or use the Vite dev server on http://localhost:5173.",
            status=404,
            content_type="text/plain; charset=utf-8",
        )

    cleaned = (resource or "").lstrip("/")
    if cleaned:
        if ".." in Path(cleaned).parts:
            raise Http404("Invalid path")
        candidate = (dist_dir / cleaned).resolve()
        try:
            candidate.relative_to(dist_dir)
        except ValueError as exc:
            raise Http404("Invalid path") from exc
        if candidate.is_file():
            ctype, _ = mimetypes.guess_type(str(candidate))
            return FileResponse(
                candidate.open("rb"),
                content_type=ctype or "application/octet-stream",
            )

    index_file = dist_dir / "index.html"
    if not index_file.is_file():
        raise Http404("index.html not found in dist/")
    return FileResponse(index_file.open("rb"), content_type="text/html; charset=utf-8")


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("executive_mis.urls")),
    re_path(r"^(?!api/|admin/)(?P<resource>.*)$", serve_spa),
]
