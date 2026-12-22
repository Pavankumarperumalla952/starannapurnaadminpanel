# Security Specification — Star Annapurna Admin Panel

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths deny read and write access.
2. **Verified Identity**: Every authenticated write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Admin Authorization**: Administrative operations require either an existing document at `/admins/$(request.auth.uid)` or the bootstrapped owner account (`pavankumarperumalla952@gmail.com` with `email_verified == true`).
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Strict Key & Size Enforcement**: Every create enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)`. Every update uses `affectedKeys().hasOnly(...)` inside action-based branches wrapped by `isValid[Entity](incoming())`. Every string and array enforces bounded `.size()`.
6. **PII Isolation**: Customer names and phone numbers in `orders` and `reservations` are readable strictly by verified admins or the document's `ownerId`.
7. **ID Poisoning Guard**: Every single-document operation (`get`, `create`, `update`, `delete`) validates the path document ID with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. Dirty Dozen Malicious Payloads
1. **Shadow field on order create**: Include `isVerified: true` alongside required fields → `PERMISSION_DENIED`.
2. **Email spoofing without verification**: `email: "pavankumarperumalla952@gmail.com"`, `email_verified: false` → `PERMISSION_DENIED`.
3. **Self-assigned admin escalation**: Non-admin user writes `/admins/{uid}` with `role: "owner"` → `PERMISSION_DENIED`.
4. **Owner impersonation on order create**: Signed-in user sets `ownerId: "victim-uid"` → `PERMISSION_DENIED`.
5. **Poisoned path ID**: Create order at `/orders/SA-$$$invalid` or 200-char ID → `PERMISSION_DENIED`.
6. **Unbounded notes string**: `notes` containing 5,000 characters → `PERMISSION_DENIED`.
7. **Oversized items array**: `items` array with 100 entries (exceeds max 40) → `PERMISSION_DENIED`.
8. **Type poisoning on update**: Update `total` on order to `"free"` (string instead of number) → `PERMISSION_DENIED`.
9. **Immutable timestamp tampering**: Client sends historical `createdAt` instead of `serverTimestamp()` → `PERMISSION_DENIED`.
10. **PII leak via blanket list**: Non-admin lists `/orders` without `ownerId == request.auth.uid` → `PERMISSION_DENIED`.
11. **Menu mutation by non-admin**: Regular verified user updates `/menuItems/by-05` price to `1` → `PERMISSION_DENIED`.
12. **Settings tamper by non-admin**: Regular user updates `/settings/primary` `gstPercent` to `0` → `PERMISSION_DENIED`.

## 3. Red Team Verification Checklist
- [x] Shadow update blocked by `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
- [x] Email spoofing blocked by `request.auth.token.email_verified == true`.
- [x] PII blanket reads blocked on `orders` and `reservations`.
- [x] Query trust blocked (`allow list` evaluates `isAdmin()` or `resource.data.ownerId == request.auth.uid`).
- [x] Value poisoning blocked by wrapping every `allow update` inside `isValid[Entity](incoming())`.
- [x] Zero DB reads occur before `isSignedIn()` and static payload validation where applicable.
