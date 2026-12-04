# Vivah Studio commercial upgrade

Branch `commercial-platform` starts at free production commit `cfb891f`. Do not merge while the launch gates below are open.

## Repository audit

The existing Next.js App Router project uses server-rendered routes, a React Hook Form editor, Zod drafts, Framer Motion, lazy GSAP, Supabase Auth/Postgres/private storage and a signed Razorpay webhook. It had 11 template IDs, an embedded Bengali palace invitation, isolated published snapshots, RSVP rate limiting, guest links and signed asset URLs. Its latest migration set every price to zero and checkout returned HTTP 410. The commercial migration is additive and preserves historical orders, payments and published snapshots. Existing invitations, including drafts, are grandfathered. Duplicating an invitation creates a new unpaid invitation owned by the same customer.

## Delivery checklist

- [x] Branch isolation, repository audit, retain all 11 existing IDs and routes.
- [x] Free, Classic and Royal one-time plan definitions; server-calculated quotes; check captured payments by invitation; allow switches within a purchased tier; enforce draft revision, ownership, selected template, custom slug, music, event count, maps, timeline, RSVP, analytics, photo caps, timing and export at protected boundaries.
- [x] Additive commercial migration, optional expiry, configurable photo limits, account storage quota, coupons, template classifications, categories and featured status. Historical uploads without recorded sizes count conservatively as 3 MiB against future uploads.
- [x] Editor music start position and delay, native pause/volume/mute, gallery, milestone editing, ritual switches, tablet preview and dashboard duplicate/unpublish actions.
- [x] Theme catalogue, pricing comparison, category pages, favourites on device, plan/category/search filters, related links, new artwork thumbnails, illustrated invitation link in the landing hero.
- [x] Dashboard displays purchased plan, order status and owner-scoped receipt; paid QR download and owner-scoped export manifest.
- [x] Thirty new scene assets, programmatic group animations, scene-specific opening transforms, subset of scene-specific interactions and framing, shared story renderer loaded on demand, motion reduction and viewport-aware animation.
- [x] New-scene offline documents embed artwork, uploaded imagery, uploaded or library audio, dates, schedule and countdown. Remote music URLs require replacement by an upload for export.
- [x] Demo names and ceremony/reception dates; Asia/Kolkata countdown; guest Open Graph image route, category sitemap and draft-preview crawler exclusion.
- [ ] Complete bespoke multi-scene narrative, character/environment animation and closing choreography for every theme. The current new designs share a renderer; visual acceptance remains open.
- [ ] Portrait slots for each partner, section ordering/visibility, animation intensity, alternate opening selection, full English/Bengali/Hindi guest copy (story controls support all three), ambient mixes and full-screen preview controls.
- [ ] Consistent publishing-time feature breakdown and upgrade quote in the editor; admin configuration of individual feature switches; plan relationships validation when editing pricing and limits.
- [ ] Popularity ranking from measured traffic, animation-level filtering, admin conversion/storage reports and refund-state reconciliation.
- [ ] Test parallel upgrade checkouts with different plans/coupons, stale unpaid orders, retries after pricing changes and provider capture timing before permitting real-money transactions. Validate expired coupons and hosting changes on a linked staging project.
- [ ] Full signed-in journey against hosted Supabase and Razorpay test mode, including customer receipt, dashboard, QR and export. Retest existing invitation data with a production-like backup.
- [ ] Extend offline exports to the 11 original themes, all interactive story and ritual sections and full guest-language parity.
- [ ] Accessibility and visual review at handset/tablet/desktop sizes, VoiceOver/TalkBack, Safari/iPhone and WhatsApp in-app browser; slow-network and battery profiling.

## Theme acceptance matrix

“Scene” means an actual original animated SVG registered in the editor and marketplace. “Smoke” covers opening activation, names/details rendering, 390px overflow, generation of single-file HTML, re-reading that file in an offline browser context, illustration decoding and an embedded audio source. These tests do not certify the full creative brief.

| Theme | Scene | Browser + offline smoke | Full creative acceptance |
|---|---|---|---|
| Universe of Love | Implemented | Passed | Open |
| Journey of Love | Implemented | Passed | Open |
| Underwater Love | Implemented | Passed | Open |
| The Wedding Premiere | Implemented | Passed | Open |
| Enchanted Forest | Implemented | Passed | Open |
| Retro Gaming Wedding | Implemented | Passed | Open |
| Japanese Cherry Blossom | Implemented | Passed | Open |
| The Museum of Us | Implemented | Passed | Open |
| Time Machine Wedding | Implemented | Passed | Open |
| Magical Library | Implemented | Passed | Open |
| Hot Air Balloon Wedding | Implemented | Passed | Open |
| Flight to Forever | Implemented | Passed | Open |
| Egyptian Fantasy | Implemented | Passed | Open |
| Winter Wonderland | Implemented | Passed | Open |
| Origami World | Implemented | Passed | Open |
| Music Festival Wedding | Implemented | Passed | Open |
| Secret Agent Wedding | Implemented | Passed | Open |
| Carnival of Love | Implemented | Passed | Open |
| Monsoon Romance | Implemented | Passed | Open |
| Dream World | Implemented | Passed | Open |
| Royal Bengali Rajbari | Implemented | Passed | Open |
| Bengali Zamindar Bari | Implemented | Passed | Open |
| Fairytale Castle | Implemented | Passed | Open |
| Bengali Wedding Rituals | Implemented | Passed | Open |
| Magical Lotus Garden | Implemented | Passed | Open |
| Vintage Love Letter | Implemented | Passed | Open |
| Bengali Patachitra | Implemented | Passed | Open |
| Luxury Floral Wedding | Implemented | Passed | Open |
| Royal Peacock Wedding | Implemented | Passed | Open |
| Golden Mandap | Implemented | Passed | Open |

## Validation and release

Use `npm run lint`, `npm run typecheck`, `npm run test:db`, `npx next build --webpack` and `npm run test:workflows`. Start the local production server. Set `TEST_BASE_URL` and optionally `CHROME_PATH`, then run `npm run test:browser`, `node scripts/test-commercial-scenes.mjs` and `node scripts/test-soundtracks.mjs`. The HTTP suite uses simulated provider endpoints. The database suite runs real SQL in embedded PostgreSQL.

The new migration is `supabase/migrations/202612040001_commercial.sql`. Apply migrations to a staging database in filename order, check old snapshots and receipts, then configure the existing Vercel project's Preview environment from `.env.example`. Keep Supabase service-role, Razorpay key secret, webhook secret and RSVP rate-limit secret server-only. The callback verifies a receipt; the signed capture webhook is the authority for granting access. Verify separately that UPI, cards and net banking are enabled for the merchant account.

Use a Vercel branch preview with staging keys and its own canonical origin, SMTP redirect URLs and webhook endpoint. Promote only after the launch checklist and a database backup/restore rehearsal. The production branch and production database have not been modified by this upgrade.
