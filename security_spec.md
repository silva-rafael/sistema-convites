# Conviva Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Event Ownership**: Every document in `/events/{eventId}` must declare `ownerId == request.auth.uid` on creation, created only by a verified Google user (`request.auth.token.email_verified == true`), and `ownerId` + `createdAt` are immutable thereafter.
2. **Scoped Host Queries**: Listing `/events` is strictly restricted to `resource.data.ownerId == request.auth.uid`. Hosts cannot scrape other hosts' events.
3. **RSVP Privacy & Master Gate**: Every RSVP lives at `/events/{eventId}/rsvps/{rsvpId}`. Full list queries (`allow list`) are restricted exclusively to the verified event owner (`get(/databases/$(database)/documents/events/$(eventId)).data.ownerId == request.auth.uid`). RSVPs require an existing parent event (`exists(...)`) and cannot be deleted by guests.
4. **Album Moderation & Like Integrity**: Media items live at `/events/{eventId}/media/{mediaId}`. Creation is allowed only if the parent event exists and either `albumEnabled == true` or the caller is the event owner, with initial `likes == 0` and `durationSec <= 30`. Non-owner updates can modify ONLY `likes` by `+1` or `-1`. Deletion is restricted strictly to the event owner.
5. **Temporal Integrity & Path Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars) and `createdAt`/`updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Event Creation**: `POST /events/evt1` without `request.auth` -> `PERMISSION_DENIED`.
2. **Unverified Email Event Creation**: `POST /events/evt1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Owner Spoofing**: `POST /events/evt1` where `ownerId` != `request.auth.uid` -> `PERMISSION_DENIED`.
4. **Blanket Event Scraping**: `LIST /events` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
5. **Cross-Host Event Mutation**: `UPDATE /events/evt1` by `uid_attacker` when `ownerId == uid_victim` -> `PERMISSION_DENIED`.
6. **Ghost Field Shadow Update**: `UPDATE /events/evt1` injecting `isVerified: true` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: `POST /events/evt1` with client-forged `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **RSVP List Scraping**: `LIST /events/evt1/rsvps` by unauthenticated guest or non-owner -> `PERMISSION_DENIED`.
9. **Orphan RSVP Injection**: `POST /events/nonexistent/rsvps/r1` -> `PERMISSION_DENIED`.
10. **Closed Album Upload Bypass**: `POST /events/evt1/media/m1` when `albumEnabled == false` by non-owner -> `PERMISSION_DENIED`.
11. **Like Manipulation / Caption Tampering**: `UPDATE /events/evt1/media/m1` changing `authorName` or jumping `likes` by `+99` -> `PERMISSION_DENIED`.
12. **Unauthorized Media Deletion**: `DELETE /events/evt1/media/m1` by non-owner -> `PERMISSION_DENIED`.
