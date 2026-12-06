# WORKOUT UP — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/users/{userId}` is the owner root document for each verified Google account (`userId == request.auth.uid`).
- **Strict Ownership**: A user may ONLY read, create, update, or delete their own `/users/{userId}` document and subcollection documents under `/users/{userId}/workouts/{workoutId}` and `/users/{userId}/templates/{templateId}`.
- **Parent Existence (Master Gate)**: No workout or template document can be created, read, listed, updated, or deleted unless the parent `/users/{userId}` document exists.
- **No User Enumeration**: Listing `/users` is strictly denied (`allow list: if false`).
- **Verified Accounts Only**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
- **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update.
- **Identity Immutability**: `uid`, `workoutId` (on workouts), and `templateId` (on templates) are immutable after creation and must match path parameters / `request.auth.uid`.
- **Strict Volumetric & Key Guards**: No shadow fields (`hasOnly`), every string is length-bounded, and every array is size-bounded with first-element structural validation.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `auth = null` attempting `get /users/u1/workouts/100`.
2. **Unverified Email Spoof**: `auth = { uid: "u1", token: { email_verified: false } }` attempting `create /users/u1`.
3. **Cross-User PII/Profile Get**: `auth = { uid: "u2", token: { email_verified: true } }` attempting `get /users/u1`.
4. **Cross-User Collection List**: `auth = { uid: "u2", token: { email_verified: true } }` attempting `list /users/u1/workouts`.
5. **Identity Spoofing on Create**: `u1` creating `/users/u1/workouts/100` with `{ uid: "u2", ... }`.
6. **Shadow Field Injection on Create**: `u1` creating `/users/u1/workouts/100` with extra ghost field `{ isAdmin: true }`.
7. **Shadow Field Injection on Update**: `u1` updating `/users/u1/workouts/100` with `{ name: "OK", isVerified: true }`.
8. **Immutable Field Tampering**: `u1` updating `/users/u1/workouts/100` attempting to mutate `createdAt` or `workoutId` or `uid`.
9. **Client Timestamp Forgery**: `u1` creating `/users/u1/templates/tpl1` with `createdAt != request.time`.
10. **Path ID Poisoning**: `u1` creating `/users/u1/templates/bad..id$!` or 200-char ID.
11. **Value / Resource Poisoning (Oversized String / Oversized Array)**: `u1` updating `/users/u1/workouts/100` with `name` of 500 chars or `sets` of 200 items or `sets[0]` not a valid map.
12. **Orphaned Subcollection Write (Master Gate Bypass)**: `u1` creating `/users/u1/workouts/100` when parent `/users/u1` does not exist.
