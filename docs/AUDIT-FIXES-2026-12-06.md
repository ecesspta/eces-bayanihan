# December 6 audit fixes

Addresses ECES-01 through ECES-05 from the edge-case audit.

- Reject new direct child-safety submissions before saving when no authorized intake account is ready. Preserve the original protected record after school reassessment. Reassessment does not transfer its body, attachments or notes to ordinary SPTA officers. Legacy safety-marked and returned reports are conservatively restricted to the School Head during normal state maintenance.
- Clear private client state, tokens and private UI resources after sign-out even when the server fails. Ignore state/action responses that started before local sign-out. Distinguish local sign-out from confirmed server revocation.
- Apply the account failure counter only to incorrect credentials, keeping the independent connection throttle.
- Limit practice and live service-worker cleanup to their own cache prefixes.
- Show school routing and reassessment labels consistently, including Filipino wording.

## Verify

Requires Node.js 24 with node:sqlite available.

```
node scripts/build-edge.cjs
node tests/audit-regression.cjs
node tests/client-regression.cjs
```

The recorded run passed 70 domain/API assertions and 49 client/build/cache assertions. Fixtures and credentials are synthetic and use an in-memory database. These tests do not contact production.

The backend source now preserves the previously published bundle's newer receipt/projection fixes. The builder reads checked-in root source files and the existing sample PDF, so a fresh checkout can regenerate the reviewed function. Tests compare generated rule/core modules against their source.

## Release the server as well as Pages

GitHub Pages publishes the static frontend. It does not deploy Supabase functions.

Deploy `supabase/functions/eces/index.ts` to the existing `eces` function in Supabase project `fjbmejltekdfdbvpwqnm`, retaining its existing secrets and function authentication configuration. No database reset, seed action, schema replacement or credential change is required. The response header identifies this release as `X-ECES-Release: 20261206-1`. Normal API state responses include `safetyProtocol: 2`.

The live frontend blocks direct child-safety submission and reassessment while that server capability is absent. This also blocks evidence uploads from the child-safety form before they start. Other ordinary app workflows remain available. Do not remove this deployment safeguard to work around an older backend.

Confirm the deployed function revision and test authorized staging accounts before treating confidential reporting as released. Local sign-out without a server response cannot guarantee remote token revocation. Restricting old records cannot undo access that occurred before this fix.

## Production verification — December 6, 2026

The prepared function was deployed to the existing `eces` function as **version 41**, status **ACTIVE**. Its prior `verify_jwt: false` configuration was preserved because the application implements its own account/session authorization. The retrieved deployed source exactly matched the checked-in generated function. No secrets or authentication settings were changed.

Verification after deployment:

- Public state request returned HTTP 200, release `20261206-1`, and `safetyProtocol: 2`.
- Guest state contained zero private cases.
- An unauthenticated announcement action was rejected with HTTP 401.
- A read-only aggregate database query found zero legacy safety-marked/returned reports without a protection record. No report bodies or identities were read for that check.
- The local regression suite passed 70 domain/API assertions and 49 client/build/cache assertions. Authenticated production writes were not used as tests.
- GitHub Pages completed deployment of the frontend fixes. Browser verification of the updated practice application confirmed that the old synthetic returned report was absent from the chairperson's view and retained in the School Head's view, with school routing labels.

Supabase's separate database advisor also reported pre-existing hardening warnings for the mutable search path on `public.keep_school_history` and executable `SECURITY DEFINER` function `public.rls_auto_enable`. These were not changed by the function deployment and need a focused review of trigger definitions and role grants before altering them. RLS-with-no-policy notices on backend-only tables were informational; no public policies were added.

Advisor references: [function search path](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable), [anonymous function execution](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [authenticated function execution](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
