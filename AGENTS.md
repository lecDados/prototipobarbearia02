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

## Project architecture

- Store public plan and promotion customization on the owner-scoped barbershop row; authenticated saves use RLS and public reads expose only customization through a slug-scoped RPC, so customer pages never read account data.

- Each menu module has its own route sharing the AppShell component (menu + header), so pages are linkable and SEO-distinct.
- The management chat is a single-session, local intent assistant; it reads the demo metrics and gates chat-based mutations behind Pro messaging.
- Dashboard alone opts into the shared header highlight area; BarberNews preserves its dark animated frame but contains social links and typed management shortcuts, not news content.
- Online queue: public clients use SECURITY DEFINER RPCs (fila_publica/entrar_fila/sair_fila) and a data-free public broadcast topic 'fila-<slug>' so anon never reads the fila table directly.
- Public wait countdowns use a browser-persisted estimate keyed to the customer ID, queue prefix and service duration; restored customer identities must be validated by the private entry token, because shared queue links are not customer credentials.
- The barber queue lives under the authenticated layout and uses bearer-authenticated server functions with owner-scoped RLS, so the persisted account session replaces PINs without making management public.
- Keep the customer queue route non-nested (`fila_.$codigo`) relative to the barber panel, so public customer pages never inherit the management shell or its home navigation.
- Dashboard owns the combined wallet view; keep /carteira as a redirect so existing links remain valid.
- Financial totals and chat financial replies share the owner-scoped completed-queue ledger; browser-local manual records never enter wallet totals. Completion atomically snapshots the catalog price and timestamp once, and soft-deleting a wallet entry preserves attendance history without recreating income.
- Dashboard indicator slides share the account and inventory records with their pages and use the financial ledger for wallet values, preventing divergent summaries.

<!-- AGENT-MEMORY:BEGIN -->
- Plan subscriptions start as validated public pending requests with server-derived prices; owner-only RLS manages confirmation, rejection and removal, while payment instructions are sent manually through WhatsApp without payment integration.
- Queue push delivery uses owner-authorized atomic recipient claims and server-only Web Crypto/fetch; mark accepted sends per event, exclude appointments, and isolate delivery failures from attendance changes to prevent duplicate notices or blocked service.
- Dashboard agenda and attendance summaries use an authenticated owner-scoped queue query shared with highlight slides; reserved appointments never imply payment, and unrecorded analytics show an empty state rather than demo totals.
- Queue submissions persist the selected service on each entry via validated public RPCs; only the owner panel reads it, and the public selector reuses the default service catalog to avoid divergent options.
- Floating payment details read the existing ledger and label static bill examples separately, so examples never appear as actual customer payment records.
- Store optional appointments in the queue with a separate scheduled timestamp and atomic unique active-slot index; expose availability without customer details and restore reservations only with the private entry token.
- Provision a missing barber queue using the authenticated user's RLS client with conflict-safe owner insertion; never claim another account's queue, so remixed and newly signed-in accounts can open their own panel safely.
<!-- AGENT-MEMORY:END -->
- All management widths render one scoped glass DesktopShell with a fixed window and one scrolling content area; responsive drawers preserve a single mounted page and the welcome screen retains its legacy shell.
- DesktopDashboard reuses existing queue server calls, realtime subscriptions, subscriber hooks and attendance dialogs in presentation-only components, so dashboard shortcuts keep the same owner authorization and attendance behavior as the queue page.
- Scope management theme overrides and portal styling to the mounted glass workspace at every width so public pages keep their own theme.

- Employee balances read paginated completed attendance through the authenticated browser client and existing owner RLS, with São Paulo period bounds, so queue records stay authoritative without schema or public-queue changes.
- Menu notification dots and the bell share one AppShell notification context; match each alert to its menu destination so dismissals update all menu presentations together without changing alert sources.
- Wako's rotating bubble derives stock from the inventory's existing threshold, goals from shared planning state, and financial warnings from owner-visible paid bills/staff payments versus ledger income; never use demo bills or reserved funds as spending. Keep its timer pausable and reduced-motion aware.
