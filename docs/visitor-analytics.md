# Visitor analytics and registered users

Admin portal: App visitors shows estimated unique browsers and initial app loads/reloads. Route changes, the 15-second state refresh and admin pages do not increment counts. Metrics begin at enablement; no historical visits can be reconstructed. Reports cover today, 7, 30 and 90 days in Asia/Manila. A unique browser is not an identified person. Different devices, cleared storage and private browsing can count again; bots may be included, and blocked requests/privacy controls can reduce counts.

The app uses its existing random browser identifier. Only a server-keyed hash and random opening-event hash are stored in dedicated RLS-protected tables. No account, name, message, IP address, referrer or page URL is stored in visitor records. Duplicate event retries are idempotent. DNT/GPC opt out of counting. Old records are pruned on the next visit; reports always exclude records older than 90 days. Rotation of the admin key changes browser hashes.

GET /api/admin/analytics requires the existing admin secret. POST /api/visit validates origin, identifiers and body size, rate-limits and returns only acknowledgement. It never writes the school record or financial ledger. No analytics script or external provider is added.

Registered users lists parents and officers. An invitation or vacant HPTA seat is not a signup; sample profiles are excluded from signup totals. Deactivated registered accounts remain listed with their status. Names, masked mobile numbers, signup/last-login dates are only available to the admin endpoint. Role and status filters do not change stored accounts.

Apply supabase/analytics.sql before deploying the regenerated function. Run node --test tests/analytics.cjs and node scripts/build-edge.cjs. The local SQLite rehearsal does not collect visits and returns 503 for analytics; public hosted mode uses Postgres.
