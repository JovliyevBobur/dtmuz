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

## App architecture
- Keep signed-in screens under the client-only `_authenticated` layout and call the existing database RPCs for exam writes; the database owns timing, assignments and scoring.
- Use one root session provider and auth subscriber; shared header state must reflect login/logout without competing listeners.
- Load initial signed-in data with route loaders and Query options; keep private query keys scoped to the current user and clear caches on sign-out.
- Keep admin views under an Outlet layout; database permissions remain authoritative for every action.
- Store offline pending answers only by attempt on the current origin and remove them on finalization; never store answer keys during an active exam.

- Choose the post-login destination from a database role check, never an email or embedded credential; privileged access remains enforced by database permissions.
- Authorize private question images through storage RLS using upload ownership, assigned exam questions and scoped staff permissions; matching image access to exam access prevents question-bank downloads.
- Keep avatar files private in per-user folders, validate uploads and update the profile before deleting the old file; failed uploads must not remove the current photo.
- Keep administrator access and list query keys scoped to the viewer, and use existing permission-checked RPCs for user management; UI permissions do not replace database enforcement.
- Account deletion uses the existing request/cancellation workflow, never immediate browser-side account deletion; administrators must review requests before erasing data.
- Bulk question imports use one permission-checked database transaction and only create new or fill empty sets, so invalid batches cannot leave partial questions or overwrite existing content.

- The administrator test editor offers bulk question import only; keep single-question forms and direct multi-step question writes removed to preserve the transactional import workflow.
- Extract import documents locally through the shared bulk-import-file module with lazy browser-only readers; keep all formats on the same validated transactional save path and never render uploaded HTML.
- Bulk import parsing recognizes ordered answer blocks; preserve lowercase matching bands, nested numbering and scientist initials as content rather than isolated answer labels.
- Stage question images locally until bulk save, upload to private per-user paths, and validate ownership and metadata in the existing transactional import RPC; delete new uploads on failed imports, never after a successful import.
