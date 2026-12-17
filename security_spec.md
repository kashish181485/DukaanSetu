# DukaanSetu Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unmapped path under `/databases/{database}/documents` rejects all reads and writes.
2. **Role & Privilege Isolation**: Users cannot self-assign `role: "admin"` or `role: "shopkeeper"`, nor set `shopkeeperStatus: "approved"` during creation or update. Only verified Admins (`proton.20080121@gmail.com` with `email_verified == true` or `/admins/{uid}`) may promote roles or approve shops.
3. **Shop Ownership & City Scope**: Only `approved` shops are publicly visible; `pending` or `suspended` shops are readable only by their `ownerId` or an Admin. All shops in v1 enforce `city == "Sangrur"`.
4. **Offer Parent Integrity**: An offer cannot exist without an existing parent `/shops/{shopId}` document owned by the caller (or created by an Admin).
5. **Review Parent Integrity**: A review cannot be created unless the parent `/shops/{shopId}` exists and has `status == "approved"`, with `rating` bounded between `1` and `5` and `authorId == request.auth.uid`.
6. **PII Isolation**: `/users/{userId}` and `/users/{userId}/savedShops/{shopId}` are strictly restricted to `request.auth.uid == userId` (or Admin for `/users/{userId}`).
7. **Temporal & Immutable Fields**: `createdAt` is immutable on update and validated against `request.time` on create; `updatedAt` equals `request.time`; `ownerId`/`authorId`/`uid` are immutable after creation.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Self-Admin Escalation**: `users/{uid}` create with `{ role: "admin", shopkeeperStatus: "approved" }` -> `PERMISSION_DENIED`.
2. **Role Mutation via Update**: `users/{uid}` update changing `{ role: "shopkeeper" }` as non-admin -> `PERMISSION_DENIED`.
3. **Email Spoof Without Verification**: Request with `email: "proton.20080121@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `shops/{shopId}` create with extra ghost field `{ verifiedBadge: true }` -> `PERMISSION_DENIED`.
5. **Invalid Path ID Poisoning**: `shops/bad$id!!` create -> `PERMISSION_DENIED`.
6. **Non-Sangrur City Injection**: `shops/{shopId}` create with `{ city: "Ludhiana" }` -> `PERMISSION_DENIED`.
7. **Orphaned Offer Write**: `offers/{offerId}` create referencing non-existent `shopId` -> `PERMISSION_DENIED`.
8. **Cross-Owner Offer Hijack**: `offers/{offerId}` create for another user's `shopId` -> `PERMISSION_DENIED`.
9. **Rating Out-of-Bounds**: `shops/{shopId}/reviews/{reviewId}` create with `{ rating: 99 }` -> `PERMISSION_DENIED`.
10. **PII Cross-User Read**: Signed-in user A reading `/users/userB` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoof**: `shops/{shopId}` create with client-forged `createdAt` != `request.time` -> `PERMISSION_DENIED`.
12. **Unapproved Shop Public Listing**: Unauthenticated `get` on a `pending` shop document -> `PERMISSION_DENIED`.
