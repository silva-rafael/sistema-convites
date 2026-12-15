/**
 * Verification test specification for Conviva Firestore Security Rules.
 * Covers all 12 adversarial "Dirty Dozen" payloads from security_spec.md.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 'DD-01',
    name: 'Unauthenticated Event Creation',
    path: 'events/evt-attack-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Unverified Email Event Creation',
    path: 'events/evt-attack-2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Owner Spoofing on Event Create',
    path: 'events/evt-attack-3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Blanket Event List Scraping',
    path: 'events',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Cross-Host Event Mutation',
    path: 'events/evt-victim',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Ghost Field Shadow Update',
    path: 'events/evt-victim',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Timestamp Forgery on Create',
    path: 'events/evt-attack-7',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Unauthorized RSVP List Scraping',
    path: 'events/evt-victim/rsvps',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Orphan RSVP Write without Parent Event',
    path: 'events/nonexistent-evt/rsvps/rsvp-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Closed Album Upload Bypass',
    path: 'events/evt-closed-album/media/m1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Like Jump / Caption Tampering on Media',
    path: 'events/evt-victim/media/m1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Unauthorized Media Deletion',
    path: 'events/evt-victim/media/m1',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
  },
] as const;
