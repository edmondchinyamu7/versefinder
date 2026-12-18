# VerseFinder 3.0 — Phase 1 Technical Audit

**Repository:** `edmondchinyamu7/versefinder`  
**Branch inspected:** `main`  
**Audit scope:** Repository structure, documented architecture, application entry points, PWA configuration, study modules, deployment configuration, and existing smoke tests.  
**Status:** Phase 1 audit completed from the GitHub repository. Runtime tests have not been executed in this remote inspection.

## 1. Executive summary

VerseFinder is an existing static web application built with plain HTML, CSS, JavaScript, and Vite. It already has a substantial Bible discovery, reading, and personal study feature set. The upgrade should preserve and strengthen these systems rather than replace them with an unrelated framework.

The application is currently local-first. Personal study information is stored in browser storage and does not synchronise between devices. The repository documentation does not establish a server-side account system, cloud personal-data backend, or administrative content-management system.

## 2. Current architecture

| Area | Current implementation | Audit finding |
|---|---|---|
| Frontend | HTML, CSS, classic JavaScript | Lightweight and static-host friendly |
| Build/dev | Vite 8 | Existing build and preview scripts |
| Main UI | `index.html`, `styles.css` | Single-page multi-view interface |
| Application logic | `app.js`, `v3.js` | Shared browser globals; classic scripts must remain compatible |
| Bible reader | `reader-study.js` | Dynamically creates reader view and study tools |
| Study tools | `study.js`, `notebook.js` | Local bookmarks, collections, journal, notes, highlights and backup |
| PWA | `manifest.webmanifest`, `platform.js`, `sw.js` | Install prompt, service-worker registration and app-shell caching |
| Offline Bible data | IndexedDB with localStorage fallback | Downloaded KJV books remain on the current device |
| Hosting | `vercel.json` | Static Vite output served from `dist` |
| Tests | `tests/smoke-test.mjs` | Node syntax checks and source-level regression assertions |

## 3. Existing capabilities confirmed in repository

- KJV verse search and topical discovery.
- Book/chapter reading and direct passage navigation.
- A 30-day guided reading plan.
- Daily verse display.
- Saved verses and custom collections.
- Prayer journal with editing.
- Personal notes, highlights, tags and study notebook.
- Reading progress and monthly history.
- JSON export and restore for personal study data.
- Offline KJV book downloads and full-Bible download controls.
- PWA manifest, installation handling and service-worker caching.
- Chichewa Bible copyright boundary documented; full text is not redistributed without permission.

## 4. Important limitations and risks

### P0 — Preserve existing user data
The current application stores personal data locally. Any refactor must retain existing storage keys and backup compatibility. Do not clear, rename, or migrate user data without a tested, reversible migration.

### P0 — Do not invent cloud accounts
Authentication and cloud synchronisation are not present in the documented architecture. Adding them would require a deliberate backend decision, database design, privacy policy, access controls, and migration plan. Do not imply that user data syncs until it is implemented and verified.

### P1 — Separate local and cloud expectations
The UI and documentation must clearly state when notes, reading history, and bookmarks are device-local. If accounts are introduced in a later phase, retain a safe local-only mode and provide a controlled import/sync path.

### P1 — Bible data reliability and licensing
The KJV reader fetches data from the external Midvash Bible Data repository. Network failure, data shape changes, and unavailable books need graceful handling. Continue respecting the documented Chichewa Bible copyright restriction.

### P1 — PWA cache correctness
The service worker uses a versioned app-shell cache and deletes older VerseFinder caches on activation. Every new static dependency must be included in the build copy list and appropriate offline cache. Cache version changes must accompany meaningful shell changes.

### P1 — Security boundaries
The current local-first application has no server-side user roles or admin boundary. Browser storage is not a secure vault. Do not store credentials or sensitive secrets in frontend files or local storage. Any future server-side feature must enforce permissions on the server and database.

### P2 — Accessibility and mobile quality
The app already includes a skip link, accessible labels, dialog semantics for the mobile More panel, and reduced-motion styling. Continue testing keyboard navigation, focus restoration, screen-reader status announcements, contrast, touch target sizes, and narrow screens.

### P2 — Deployment headers
The Vercel configuration already includes several defensive headers. Review CSP and other applicable headers carefully against the external Bible-data source, fonts, and current asset requirements before adding restrictive policies.

## 5. Phase-by-phase implementation roadmap

| Phase | Priority work | Completion evidence |
|---|---|---|
| 1. Audit | Establish current architecture and constraints | This audit document |
| 2. UI/UX | Refine visual consistency, responsive layouts, focus states and feedback | Mobile/desktop review and regression tests |
| 3. Discovery | Improve query parsing, reference search, result states and search performance | Search tests for keywords, phrases, aliases and invalid references |
| 4. Reading | Strengthen chapter/verse navigation, study interactions and progress continuity | Reader and study regression tests |
| 5. Accounts | First decide whether cloud accounts are required; design secure optional sync without breaking local mode | Auth/security tests and tested local-data migration, if backend is approved |
| 6. Engagement | Improve daily verse, sharing, reading plans and discovery recommendations | Functional tests for each shipped feature |
| 7. PWA | Verify installability, offline shell, offline Bible data and update lifecycle | Production-origin PWA and offline tests |
| 8. Administration | Only introduce a real admin system with a defined backend and server-side authorisation | Permission tests and audit trail |
| 9. QA | Run syntax, smoke, build, accessibility, security and responsive checks | Passing CI/build and documented manual checks |
| 10. Launch | Verify production environment, deployment and live behavior | Deployment URL, release commit and post-deploy checklist |

## 6. Recommended execution order

1. Keep the current static architecture while completing UI, search, reader, and PWA improvements.
2. Preserve the existing local storage schema and JSON backup format.
3. Do not add a backend merely to satisfy an abstract accounts requirement. First document the trade-offs and confirm a suitable existing or approved backend.
4. Build administration only after a secure server-side data model exists.
5. Add automated tests around existing behavior before large refactors.
6. Commit each verified phase separately and keep the default branch deployable.

## 7. Phase 1 verification status

- Repository and default branch inspected.
- Main entry points and package scripts inspected.
- PWA manifest, service worker, and deployment configuration inspected.
- Reader and study modules inspected.
- Existing smoke-test coverage inspected.
- No application source code or user data was changed during the audit.
- Runtime `npm test` and `npm run build` were not run during this remote GitHub inspection.

**Phase 1 result:** Audit and upgrade roadmap documented. Phase 2 can proceed with the existing implementation as its baseline.
