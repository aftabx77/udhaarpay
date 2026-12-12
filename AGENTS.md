<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Signed-in app lives at /app under src/routes/_authenticated (ssr:false gate); / is a public landing. Why: session is in localStorage.
- Payment/reminder logic (totals, overdue, UPI + WhatsApp links) lives in src/lib/udhaar.ts with tests in src/test/udhaar.test.ts. Why: single tested source for money rules.
- "Collected this month" uses customers.paid_at, set when marking paid. Why: due_date/created_at don't reflect collection time.
- Guest mode uses browser-local storage and an explicit guest URL flag to share the existing /app screen without granting access to account data. Why: guest records stay separate from signed-in records.
- Public payment confirmation uses a random per-link token and a narrow database function, never direct anonymous customer-table updates. Why: a shared record ID alone must not grant write access to customer data.
