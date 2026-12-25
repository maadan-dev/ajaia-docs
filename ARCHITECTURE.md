# Architecture & Prioritization Note — Ajaia Docs

## 1. Product Scoping & Prioritization

Given the 4-hour timebox, I intentionally prioritized a **deep, reliable end-to-end vertical slice** over shallow coverage of every Google Docs feature:

### Prioritized (Shipped End-to-End)
1. **Coherent Rich-Text Editing:** Built on **Tiptap (ProseMirror)** instead of raw `contentEditable`, avoiding cross-browser cursor/formatting bugs while supporting Bold, Italic, Underline, H1–H3, lists, blockquotes, and Undo/Redo.
2. **Real Backend Access Control:** All reads, edits, deletes, and share mutations flow through a dedicated `DocumentService` (`src/lib/service.ts`) that enforces `owner`, `editor`, and `viewer` permissions server-side—not just hiding buttons in the UI.
3. **Practical File Import Pipeline:** Server-side conversion for `.txt`, `.md` (`marked`), and `.docx` (`mammoth`) with strict extension allowlisting, 2 MB size cap, and HTML sanitization (`sanitize-html`) before storage.
4. **Zero-Friction Reviewability:**
   - **Seeded 3-User Switcher** (`Alice`, `Bob`, `Carol`) so reviewers can test Owner → Editor → Viewer → Unauthorized (`403`) flows in seconds without registering multiple accounts.
   - **Dual-Mode Storage Adapter (`DocumentStore`):** Uses **Supabase Postgres** in production (persisting across Vercel serverless invocations) and automatically falls back to an atomic **Local JSON File Store** (`.data/store.json`) when env vars are omitted, so local review (`npm install && npm run dev`) and automated Vitest runs require zero external credentials.

### Deliberately Deprioritized (Scope Cuts)
- **Real-time multi-cursor CRDT sync (Yjs / WebSockets):** Requires stateful WebSocket infrastructure and conflict resolution that would consume the entire timebox; instead, I implemented debounced autosave + manual Save with clear status feedback.
- **Full OAuth / Password Authentication:** Seeded demo users with `x-user-id` request headers demonstrate the exact same server-side RBAC boundaries without adding signup friction for reviewers.
- **Inline Image/Binary Attachments:** Focused file upload on `.txt`/`.md`/`.docx` → editable document import so files enter the core editing workflow cleanly without requiring S3/object-storage provisioning.

## 2. System Architecture

```text
Browser (Next.js App Router + Tiptap)
  │  x-user-id header (active demo user)
  ▼
Next.js API Route Handlers (/api/users, /api/documents, /upload, /[id], /shares)
  │
  ▼
DocumentService (src/lib/service.ts)
  ├── Input validation (titles, permissions, file types/sizes)
  ├── HTML Sanitizer (src/lib/sanitize.ts)
  ├── File Parser (src/lib/file-import.ts: .txt / .md / .docx)
  └── RBAC Enforcement (owner / editor / viewer / 403)
  │
  ▼
DocumentStore Interface (src/lib/storage.ts)
  ├── SupabaseDocumentStore (Production Postgres on Vercel)
  └── LocalFileDocumentStore (Atomic .data/store.json for local dev & tests)
```

## 3. Data Model

Three normalized tables (`supabase/schema.sql`):
- **`users`**: `id`, `name`, `email`, `role_label`, `avatar_color`
- **`documents`**: `id`, `title`, `content_html`, `owner_id`, `source_filename`, `created_at`, `updated_at`
- **`document_shares`**: `id`, `document_id`, `shared_with_user_id`, `permission` (`viewer` | `editor`), `created_at` with `UNIQUE(document_id, shared_with_user_id)` and `ON DELETE CASCADE`

## 4. What I Would Build Next (With Another 2–4 Hours)

1. **Real Authentication (Supabase Auth / Magic Links)** replacing the demo `x-user-id` header with signed session cookies/JWTs and Postgres Row Level Security (RLS).
2. **Document Version History (`document_revisions` table)** saving periodic snapshots with one-click diff/restore.
3. **Optimistic Concurrency Control (`version` column)** so two editors saving around the same time receive a clean conflict warning instead of last-write-wins.
4. **Real-Time Presence & Collaboration** via Yjs + Supabase Realtime or a dedicated WebSocket provider.
