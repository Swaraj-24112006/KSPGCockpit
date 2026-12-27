# Phase 4: photo storage

- Model `Photo`: UUID, object key, kind (overview, critical, before, after, override), uploader `user_id`,
  zone, shift, content type, size, server timestamp, consumed_at.
- Storage service over the private bucket `five-s-evidence`, configured from `.env`.
- `POST photos/` (multipart): accept JPEG, PNG or WebP by checking file content, not just the name.
  Make the size limit a setting (default 8 MB). Generate the object key on the server.
- `GET photos/{id}/`: check factory and shift scope, then stream the file or return a short-lived URL 
  reachable by the browser.
- A photo is attached once, only by its uploader, and only to a record of the same zone and matching kind.
- Command `purge_orphan_photos` removes unattached uploads older than 24 hours.

Done when: tests (storage mocked) cover bad type, oversize, reuse, another user's photo and out-of-scope download.
