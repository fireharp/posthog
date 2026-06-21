# Tag Management Plan

## Summary

Tag management should be a PostHog-native workflow for browser pixels, server-side conversion APIs, consent-aware firing, GTM imports, publishing, version rollback, and troubleshooting. The first backend slice implements the publishing contract before the SDK invents its own config shape: mutable workspace drafts become immutable versions, and environments point at published versions.

The product should feel closer to Data Pipelines and App Health than to a generic GTM clone, while keeping GTM's workspace/version/environment model. Tags use PostHog data, triggers, consent snapshots, logs, and diagnostics to answer the operational question users actually have: did the pixel or CAPI event fire, was the payload complete, and if not, why?

## Storybook-First UX

The prototype lives in `products/tag_management/frontend` and is fixture-driven.

- Main tabs: `Tags`, `Versions`, `Triggers`, `Diagnostics`, `Imports`.
- Primary actions: `Add tag`, `Add trigger`, `Create version`, `Publish`, `Import from GTM`.
- `Tags` shows configured browser, server, and hybrid tags with provider, delivery mode, consent state, trigger usage, firing activity, match rate, and health.
- `Add tag` starts with a provider picker, then shows a configured Meta hybrid tag with credentials, event mapping, consent gates, deduplication, payload preview, and publish checklist.
- `Versions` shows unpublished workspace changes, live and preview environment pointers, immutable version history, and rollback by republishing an older version.
- `Triggers` shows a reusable trigger library and basic/advanced trigger builder states.
- `Diagnostics` reuses the App Health issue-card pattern to explain skipped or failed firing with evidence and recommended fixes.
- `Imports` shows GTM container upload, supported items, review warnings, unsupported items, and invalid-file handling.

Storybook states:

- `EmptyState`
- `TagsHealthy`
- `TagsWithIssues`
- `AddTagProviderPicker`
- `AddTagMetaHybridConfigured`
- `AddTagConsentBlocked`
- `VersionsPublishing`
- `AddTriggerBasic`
- `AddTriggerAdvancedConditions`
- `DiagnosticsAllClear`
- `DiagnosticsPixelDidNotFire`
- `DiagnosticsConsentDenied`
- `DiagnosticsProviderRejected`
- `DiagnosticsPayloadIncomplete`
- `DiagnosticsDeduplicationMissing`
- `ImportGTMReadyToApply`
- `ImportGTMMixedSupport`
- `ImportGTMInvalidFile`
- `LoadingState`
- `MobileNarrow`

## Product Architecture

Add the product as `products/tag_management` following the monorepo product layout, with `products/tag_management/backend` registered in `PRODUCTS_APPS`.

Core backend concepts:

- `TagWorkspace`: mutable draft JSON for tags, triggers, diagnostics, imports, and consent state.
- `TagVersion`: immutable compiled snapshot with a monotonic product version number, name, description, source config, and browser-safe SDK config.
- `TagPublication`: environment pointer from `live` or `preview` to a `TagVersion`.
- `TagImportJob`: GTM parse results, warnings, unsupported items, and created disabled drafts.
- `TagConsentMapping`: project-level mapping from CMP/Consent Mode signals to PostHog consent categories.

Initial APIs:

- `GET/PATCH /api/projects/:id/tag_management/workspace`
- `GET/POST /api/projects/:id/tag_management/versions`
- `POST /api/projects/:id/tag_management/versions/:version_id/publish`
- `POST /api/projects/:id/tag_management/versions/:version_id/restore_to_workspace`
- `GET /api/projects/:id/tag_management/published_config`
- `POST /api/projects/:id/tag_management/imports/parse`
- `POST /api/projects/:id/tag_management/imports/:import_id/apply`
- `POST /api/projects/:id/tag_management/diagnostics/evaluate`

`RemoteConfig.build_config()` emits `tagManagement` only from the current `live` publication. The SDK config keeps `version: 1` as the wire schema version and adds product publication identity under `publication`.

The implementation should reuse existing CDP/HogFunction execution where possible instead of creating a separate runtime.

## GTM And Consent Compatibility

GTM compatibility starts as import assistance, not arbitrary GTM runtime execution.

- Parse GTM container JSON exports into a review plan.
- Convert supported provider tags into disabled PostHog draft tags.
- Parse `.tpl` custom templates for metadata, fields, permissions, and recognizable provider patterns.
- Do not execute arbitrary custom HTML or template JavaScript.
- Show unsupported items clearly and preserve enough metadata for manual migration.

Consent should fail closed.

- Support Google Consent Mode keys first: `ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`.
- Support CMP mapping through purpose/category names so systems like Ketch can map `advertising`, `analytics`, and similar purposes to tag requirements.
- Show consent as a first-class firing reason in diagnostics.

## Provider Scope

MVP providers:

- Meta Pixel + Conversions API
- TikTok Pixel + Events API
- Google Ads / Enhanced Conversions
- Google Tag Manager loader
- Server-side GTM endpoint relay

Reuse current CDP templates where already present, including Google Ads, TikTok Ads, LinkedIn Ads, Microsoft Ads, Reddit Ads, Snapchat Ads, and the GTM loader. Add or restore first-class Meta support because the local template registry has references but no actual Meta Ads destination template.

Fast-follow providers:

- GA4 native
- AppLovin
- Pinterest
- X
- Criteo

## Diagnostics Requirements

Diagnostics are the differentiator and should explain firing outcomes without making users inspect raw logs first.

Each diagnostic result should show:

- Matched trigger or skipped trigger.
- Browser firing status.
- Server firing status.
- Consent snapshot and required consent.
- Payload completeness.
- Provider response.
- Deduplication key status.
- Linked event, logs, and test action.
- Recommended fix.

Recommended fixes should be structured, not just explanatory copy. Each result should be able to produce a PostHog Code task with:

- Problem summary.
- Evidence from the diagnostic run.
- Affected repository and likely files or product surfaces.
- Draft prompt.
- Acceptance checks.
- Blocking reason when a human compliance or consent decision is required.

The Storybook prototype treats this as a static handoff. Later product work should wire the primary action to the existing `posthog-code://new?prompt=...` flow or the Tasks product once task creation APIs are available. This matches PostHog Code's public direction: use product signals to diagnose issues and generate pull requests for fixes.

Important failure states:

- Pixel did not fire.
- Consent denied or missing.
- Provider rejected request.
- Required payload fields missing.
- Browser and server deduplication mismatch.
- Credentials missing or expired.
- Tag disabled, draft, or not published to the current environment.

## Verification

For the Storybook UX milestone:

- Run Storybook with `pnpm storybook`.
- Open `Products/Tag management`.
- Verify all listed stories render.
- Check desktop and narrow mobile viewport.
- Confirm no text overflow or overlapping controls.
- Confirm disabled, loading, success, warning, and error states are represented.

For later product implementation:

- Unit test parser behavior for GTM JSON and `.tpl`.
- Backend tests for workspace updates, immutable version creation, live publication pointer updates, rollback by republishing an older version, and remote config emission only when live is published.
- Backend tests for tag CRUD, trigger assignment, import draft creation, consent fail-closed behavior, and diagnostic reason ordering.
- Frontend tests for primary scene states.
- Browser verification of the actual route before marking the product implementation complete.
