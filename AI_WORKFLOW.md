# AI-Native Workflow Note — Ajaia Docs

## 1. AI Tools Used
- **Antigravity (AI Coding Assistant):** Used for architecture brainstorming, scaffolding boilerplate (Next.js App Router endpoints, TypeScript types, Tailwind UI layout), drafting initial test cases, and accelerating documentation.

## 2. Where AI Materially Sped Up Execution
- **Boilerplate & Dual-Mode Persistence:** Quickly scaffolding both `SupabaseDocumentStore` and `LocalFileDocumentStore` behind a single `DocumentStore` interface saved significant repetitive CRUD wiring.
- **Tiptap + Toolbar Integration:** Accelerated wiring the Tiptap extensions (`StarterKit`, `Underline`, `Placeholder`) and accessible toolbar button states so more time could go into access control, file import validation, and end-to-end verification.
- **Rapid Test Generation:** Sped up creating isolated temp-directory test fixtures in Vitest covering RBAC edge cases (`403 FORBIDDEN`, `403 READ_ONLY`, `403 OWNER_ONLY`) and file-import failure modes.

## 3. What I Changed, Caught, or Deliberately Rejected
- **Rejected Over-Scoping to Real-Time WebSockets / Full Auth:** Rather than letting AI generate complex, fragile WebSocket/CRDT code or half-wired OAuth flows inside a 4-hour box, I locked the scope to a reliable seeded 3-user switcher + clean server-side RBAC + debounced autosave.
- **Enforced Server-Side HTML Sanitization (`sanitize-html`):** Instead of trusting raw client HTML or uncleaned Markdown/`.docx` output, I required every saved and imported HTML payload to pass through a strict tag allowlist on the backend.
- **Fixed Plain-Text Escaping Test & Behavior:** During automated test verification, an initial `.txt` XSS test asserted that `"onerror"` did not appear in the output string—which failed because `.txt` files properly HTML-escape raw characters (`<img ...>` → `&lt;img ...&gt;`) so they render safely as literal text rather than executable markup. I updated the assertion to verify both `<img` absence and `&lt;img` escaping, while separately validating tag stripping on `.md` and rich-HTML inputs.
- **Caught & Fixed 3 Real UI/Edge-Case Bugs During Live Browser Verification:**
  1. **False "Unsaved changes" state on reload:** Tiptap fired an initial `onUpdate` callback on hydration, flipping freshly loaded saved documents to `"Unsaved changes"`. Guarded `handleContentChange` against `latestDraftRef` so unchanged loads stay `"Saved"`.
  2. **Dashboard card excerpt word concatenation:** Stripping HTML tags directly merged adjacent block elements (`<h1>Title</h1><p>Body</p>` → `"TitleBody"`). Updated `extractExcerpt` to insert spaces at closing block tag boundaries before stripping tags.
  3. **Share modal flex overflow & favicon 404:** Added `min-w-0` on the collaborator `<select>` so the Share button aligned cleanly inside modal padding, and added `src/app/icon.svg` to eliminate browser favicon `404` noise.
  4. **Supabase production `GRANT` permission check:** On initial Vercel production deploy with Supabase's secure-by-default table access setting, `service_role` returned `permission denied for table users`. Surfaced safe non-secret database diagnostics, ran explicit `GRANT USAGE / GRANT ALL` for `service_role`, added those grants into `supabase/schema.sql`, and added a `/tmp` fallback on Vercel read-only filesystems.
- **SSR Hydration Guard on Tiptap:** Configured `immediatelyRender: false` in `useEditor` to prevent Next.js 15 server/client hydration mismatches.

## 4. How I Verified Correctness, UX Quality, and Reliability
1. **Automated Tests (`npm test`):** Verified CRUD persistence across fresh store reloads, HTML sanitization, Owner/Editor/Viewer/Unauthorized RBAC enforcement, share revocation, delete cascades, and `.txt`/`.md`/invalid/empty/oversized file upload handling.
2. **Production Build Verification (`npm run build`):** Verified strict TypeScript type-checking and Next.js 15 App Router production compilation with zero errors.
3. **End-to-End Browser Testing:** Manually walked through the live application in a real browser—creating and formatting documents, refreshing to confirm persistence, importing files, sharing across Alice/Bob/Carol via the user switcher, confirming Viewer read-only enforcement and `403` Access Denied behavior on unshared documents.
