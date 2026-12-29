# MISHKAT PANEL SHOP — Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every Firestore path is denied unless explicitly authorized.
2. **Admin Verification**: Only verified runtime admin (`request.auth.token.email == 'arafatrohmanmiskat555@gmail.com' && request.auth.token.email_verified == true`) or documents explicitly placed in `/admins/{uid}` have Admin privileges.
3. **Zero Unsold Key Leakage**: `/licenseKeys/{keyId}` cannot be listed or read by customers. Only Admin can list/read/create/update/delete unsold keys. Buyers see delivered keys exclusively in `/userKeys/{keyId}` where `userId == request.auth.uid`.
4. **No Self-Crediting Wallets**: On profile creation (`users/{uid}`), `walletBalance`, `totalSpent`, and `ordersCount` MUST be `0`, and `isBlocked` MUST be `false`. During profile updates by the customer, only `displayName`, `phone`, `photoURL`, and `updatedAt` may change — OR a **verified order debit** where `walletBalance` strictly decreases by exact `order.price` (`getAfter` verifies matching `orders/{orderId}` exists with `status == 'processing'`).
5. **No Duplicate Key Delivery**: Each license key moves from `available` to `sold` strictly inside a serializable Firestore transaction run by Admin (or auto-delivery listener when Admin is online). Once `status == 'sold'` or `'revoked'`, non-admin writes are blocked and Admin updates must preserve audit integrity.
6. **PII Isolation**: `/users/{uid}`, `/orders/{orderId}`, `/userKeys/{keyId}`, `/fundRequests/{requestId}`, `/walletTransactions/{txId}`, and `/notifications/{notifId}` restrict `get` and `list` strictly to `resource.data.userId == request.auth.uid` (or `userId == uid`) or `isAdmin()`.
7. **Immutable Fields & Timestamps**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create/update.
8. **Strict Key & Size Enforcement**: Every create verifies `hasAll` + `hasOnly`; every update starts with `isValid[Entity](incoming())` and uses `diff(existing()).affectedKeys().hasOnly(...)`; every string enforces `.size() <= MAX`; every path ID matches `isValidId(id)`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Self-Admin Escalation**: Customer creates `/users/u1` with `{ role: 'admin', walletBalance: 50000 }`.
2. **Wallet Inflation**: Customer updates `/users/u1` with `{ walletBalance: 99999 }`.
3. **Unpaid Order Completion**: Customer creates `/orders/o1` with `{ status: 'completed', deliveredKeyValue: 'FAKE-KEY' }`.
4. **Key Vault Scraping**: Customer calls `list` on `/licenseKeys` to steal unsold keys.
5. **Key Vault Direct Read**: Customer calls `get` on `/licenseKeys/k1`.
6. **Fake Fund Approval**: Customer updates `/fundRequests/r1` with `{ status: 'approved' }`.
7. **Cross-User Order Snooping**: Customer `u1` queries `/orders` where `userId == 'u2'`.
8. **Cross-User Key Snooping**: Customer `u1` reads `/userKeys/k2` belonging to `u2`.
9. **Spoofed Admin Email**: Unverified user with `email: 'arafatrohmanmiskat555@gmail.com'` and `email_verified: false` writes to `/panels/p1`.
10. **Shadow Field Injection**: Customer updates `/users/u1` with `{ displayName: 'Test', isVerified: true }`.
11. **Timestamp Forgery**: Customer creates `/orders/o1` with `createdAt` set to a past year instead of `request.time`.
12. **ID Poisoning**: Attacker creates `/fundRequests/<200-char-junk-id>` containing spaces and symbols.

## 3. Production Notes
- Client-side Firestore Security Rules strictly enforce zero-trust access control for the Starter Tier architecture without requiring Cloud Functions or Firebase Admin SDK IAM credentials.
- For high-volume public launch, moving payment gateway webhooks (bKash/Nagad merchant API callbacks) and instant key escrow assignment into server-side Cloud Functions with Admin SDK is recommended.
