<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Telegram notifications: bot subscribers live in `public.bot_subscribers`, added by the `/api/public/telegram/webhook` route when a user sends `/start` to the bot; the daily collector (and the admin "collect now" button) sends the fresh-tenders summary to all subscribers via the connector gateway. Why: chat IDs can only be learned from the bot conversation, never hardcoded.
- Telegram webhook auth: `X-Telegram-Bot-Api-Secret-Token` must equal base64url SHA-256 of `telegram-webhook:$TELEGRAM_API_KEY`. Why: the registered secret must be re-derivable server-side without storing a second secret.
- Admin payment recording uses an authenticated, admin-checked atomic database function with a retry-safe payment ID and extends from the later of now or existing expiry. Why: payment history and access must never diverge or double-charge on retry.
- Admin phone edits update both the Auth login identity and profile through a protected server function. Why: changing a display phone alone would break the expected login number.
- Admin password resets use the existing authenticated admin-checked user edit function, omit empty passwords and change credentials only after profile writes succeed. Why: passwords cannot be rolled back or stored in profiles.
- Admin forms share client-safe validation rules with protected server functions. Why: browser and server must enforce the same payment and identity inputs.
- Source creation and edits use shared public-HTTPS validation and authenticated admin-checked server functions; original publisher attribution remains separate from collection branding. Why: source management must not obscure provenance or accept local-network URLs.
- Collection uses Worker-compatible HTML parsing without paid AI or scraping gateways; fetch only supported public publisher hosts and reject redirects. Why: collection must not stop when AI credits run out or reach internal networks.
- Source parsers accept only explicit, consistent Gregorian deadlines, preserve original announcement text and attribution, and skip expired or ambiguous dates. Why: invented dates and contact details can cause financial harm.
- All user-facing dates and countdowns share Ethiopian-calendar formatting and Addis Ababa calendar-day rules; subscription badges derive from existing timestamps. Why: presentation must not change stored deadlines or payment access.
- Tender product membership, geographic evidence and ranking are shared client-safe rules; region and category filters combine and multi-lot notices may match multiple categories. Why: priority supplies must not disappear behind a single stored category.
- Direct university readers use an explicit host allowlist and labelled Gregorian closing dates, never post timestamps or relative dates. Why: public notices without verified deadlines must not become misleading bids.
- Scheduled and manual collector invocations process two sources per request, rotating by last-run time. Why: bounded batches prevent all-source requests from timing out.
- Official-source adapters live in client-safe parser modules with explicit host, country, open-status and deadline checks; collectors only fetch allowlisted URLs. Why: reachable pages and search matches are not evidence of an eligible tender.
- Home-screen installation uses the existing manifest and icons plus a shared browser-event-aware install control; do not add an app-shell service worker without an offline request. Why: installability must not cache stale authenticated pages or disrupt previews.

