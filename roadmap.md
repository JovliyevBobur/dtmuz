# Roadmap — Abituriyent Pro

- [x] Database: schema, RLS, roles/permissions, secret answer keys
- [x] Exam engine (server): start, session, autosave, review flag, submit, auto-submit, grading, results
- [x] Super Admin bootstrap for Admin@yzu.jbn; brand name "Abituriyent Pro" saved
- [x] Private storage buckets created for test PDFs, question images and avatars
- [ ] Scheduled auto-submit backstop job
- [x] Design system (dark/light), public pages (home, about, how-it-works, faq, privacy, terms)
- [x] Auth: login, register, forgot/reset password and email-confirmation state
- [x] Cabinet, exam selection, runner, results, history, profile and notification read view
- [x] Profile avatar upload, account deletion request and notification management
  - [x] Private avatar upload/removal, profile summary, deletion request/cancellation, notification filters and controls verified through signed-in UI and reload
- [x] Admin: real dashboard, test-set creation, bulk question import, validation and activation
- [ ] Admin: subjects, users, roles, attempts, reports, announcements, audit logs, settings
  - [x] Subject creation/editing/status and searchable user list/blocking/history; create/edit/activate/archive and block/unblock verified with a temporary admin, role removed afterward
- [ ] PDF import: text extraction + AI OCR adapter, answer key parsing, validation/activation
- [x] Subject-level bulk import of 10/30 questions and answer keys: paste, TXT and text PDF; saved and read back through signed-in UI, invalid batches and overwrite rejected.
- [x] Scoring and exam rule tests (9 tests passed)
- [x] End-to-end: admin creates/validates/activates 90 questions; start, answer, flag, reload, offline retry, submit, 9.4 score, history, sign-out verified with a test user

- [x] Super Admin provisioned and pre-confirmed without email; requested password sign-in opens /admin directly, verified through UI and reload.

- [x] Remove single-question entry/loading/editing from administrator tests; retain bulk import and test validation/activation.
- [x] Extend both question and answer uploads to Word DOCX, Excel XLSX, CSV and Markdown alongside PDF/TXT; 13 tests passed and signed-in temporary administrator validated DOCX/XLSX (30) and CSV/DOCX (10) previews without saving test data.

- [ ] Fix ambiguous biology import labels and add per-question private images to bulk imports; verify save and readback.
