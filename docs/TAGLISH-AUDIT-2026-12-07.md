# Taglish audit — 7 December 2026

The live app's Filipino option now uses conversational Taglish with consistent terms for projects, finance, approvals and school roles.

## Changes

- Reviewed navigation, dashboards, proposals, project cards, funds, finance submissions, collection handovers, activities, voting, resolutions, minutes, accounts, password recovery, privacy text, child-safety forms and admin controls.
- Added missing exact translations and dynamic message patterns, and corrected awkward or misleading wording. Examples include “official records” incorrectly translated as “officer records”, the Collecting and Disbursing Officer title, and references to status buttons that did not match their displayed labels.
- Kept money received, money allocated and money spent distinct. Cash collections do not imply a project allocation.
- Added a language switch to the admin page. Names and generated access credentials stay protected from translation.
- Language switching now translates existing elements without rebuilding unfinished forms. Amounts, references, descriptions, file inputs and signature canvases remain in place. The translation engine restores the original English text and accessible labels when switching back.
- Updated the automatic translation instructions for public, officer-authored content to request natural Taglish while preserving names, amounts, dates, quoted titles and permissions. Refreshed the translation cache namespace.
- Updated versioned script URLs and the service-worker cache.

## Verification

- `node tests/taglish-regression.cjs`: 2,303 checks passed, including numeric facts in dictionary entries and dynamic messages, protected text, form values, accessible attributes, repeated translation, English restoration and the app language callback.
- `node tests/taglish-render.cjs`: 2,950 generated screen/dialog combinations, 53 fictional profiles covering all role types, zero rendering errors. Fixtures include document queues, activities, project photos, child-safety reports and scanned finance forms.
- Independent DOM checks using LinkeDOM covered those screens plus the admin page. All 6,527 displayed peso values remained unchanged in the tested renderings, and switching languages preserved form values.
- Existing money-in form, Treasurer stand-in, client regression and backend audit regression tests passed. All transaction tests used local fictional data.
- JavaScript syntax checks and `git diff --check` passed.

## Scope and limits

The audit checked source text, generated screens and DOM behavior using fictional records. It did not submit, approve or alter any real financial transaction, report, account or school record. Personal names, receipt references, user-entered values and official print text are not rewritten as conversational interface text. The separate historical demo bundles are unchanged.

Future public free text still depends on the optional translation service. Its updated instructions improve consistency but cannot guarantee every future generated translation. The audit did not submit private user text to that service. Signed-in production workflows were not exercised by creating real records.
