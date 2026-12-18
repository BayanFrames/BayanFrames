# Firestore Security Specification (Phase 0)

## 1. Data Invariants
- `/users/{userId}` documents contain user PII (`email`, `displayName`, `photoURL`) and are strictly readable (`get`) and writable (`create`, `update`, `delete`) **only** by the owning authenticated user (`request.auth.uid == userId`).
- `/users/{userId}/drafts/{draftId}` documents store the user's autosaved BayanFrames Studio workspace using native Maps and bounded Lists (`slides`), strictly restricted to `draftId == "active"`, owner-isolated (`isOwner(userId)`), verified-email gated (`isVerifiedEmailUser()`), and **Master-Gated** on `exists(/databases/$(database)/documents/users/$(userId))`.
- Collection-wide `list` on `/users` and `/users/{userId}/drafts` is **forbidden** (`allow list: if false`) to prevent enumeration or bulk scraping.
- Every `uid` field in `/users/{userId}` and `/users/{userId}/drafts/{draftId}` MUST equal `request.auth.uid` and `{userId}`, and all path IDs (`{userId}`, `{draftId}`) MUST match `^[a-zA-Z0-9_\-]+$` with length `1..128`.
- `createdAt` and `uid` are immutable after document creation. `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
- Shadow/unknown fields (e.g., `role`, `isAdmin`, `quota`) and nested map key spoofing are rejected via strict `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)` checks.
- Every string has bounded `.size()`, every number has bounded range checks, and `slides` and `ui.selectedExportFormats` arrays enforce bounded `.size()` plus index-0 type/schema validation.
- Writes require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read of `/users/uid_alice` -> `PERMISSION_DENIED`
2. Cross-user read of `/users/uid_alice` by `uid_bob` -> `PERMISSION_DENIED`
3. Collection `list` query on `/users` or `/users/uid_alice/drafts` -> `PERMISSION_DENIED`
4. Create `/users/uid_alice` or `/users/uid_alice/drafts/active` with `uid: "uid_bob"` (identity spoofing) -> `PERMISSION_DENIED`
5. Create `/users/uid_alice` or `/users/uid_alice/drafts/active` with `email_verified: false` -> `PERMISSION_DENIED`
6. Create `/users/uid_alice` or `/users/uid_alice/drafts/active` with ghost field `isAdmin: true` -> `PERMISSION_DENIED`
7. Create `/users/uid_alice` with 500KB `displayName` string or `/users/uid_alice/drafts/active` with `title.size() > 200` / `slides.size() > 150` -> `PERMISSION_DENIED`
8. Create `/users/uid_alice/drafts/other` (non-`active` draft ID or invalid `../admin` ID) -> `PERMISSION_DENIED`
9. Create `/users/uid_alice` or `/users/uid_alice/drafts/active` with backdated client timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`
10. Update `/users/uid_alice` or `/users/uid_alice/drafts/active` mutating immutable `uid` or `createdAt` -> `PERMISSION_DENIED`
11. Update `/users/uid_alice/drafts/active` setting `slides: ["not-a-map"]` or `displayName: 12345` (type poisoning) -> `PERMISSION_DENIED`
12. Create `/users/uid_orphan/drafts/active` when parent `/users/uid_orphan` does not exist (orphan subcollection write) or cross-user delete -> `PERMISSION_DENIED`
