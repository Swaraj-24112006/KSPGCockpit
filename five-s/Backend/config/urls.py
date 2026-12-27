"""Root URL configuration for standalone 5S backend."""

from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/five-s/', include('five_s.urls')),
]
