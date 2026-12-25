# Ajaia Docs — Lightweight Collaborative Document Editor

A focused, full-stack collaborative document workspace inspired by Google Docs, built with **Next.js (App Router)**, **TypeScript**, **Tiptap**, **Tailwind CSS**, and **Supabase Postgres** (with automatic zero-config local JSON fallback for effortless local review).

## Key Features

- **Document Creation, Editing & Persistence:** Create, rename, format, autosave/manual-save, delete, and export documents. Rich-text toolbar supports **Bold**, **Italic**, **Underline**, **Headings (H1–H3)**, **Paragraphs**, **Bulleted & Numbered Lists**, **Blockquotes**, and **Undo/Redo**.
- **File Upload Import:** Upload **`.txt`**, **`.md`**, or **`.docx`** files (max **2 MB**) directly from the workspace dashboard to convert them into sanitized, editable rich-text documents. Unsupported extensions, empty files, and oversized files are rejected with clear error messages.
- **Role-Based Sharing & Demo User Switcher:** Three seeded workspace accounts (**Alice Okafor**, **Bob Mensah**, **Carol Adeyemi**) can be switched in one click from the header. Owners can grant **Editor** (`Can edit`) or **Viewer** (`View only`) access or revoke access at any time. The dashboard clearly separates **Owned by me** and **Shared with me**, and backend routes enforce access control (`403` for unauthorized reads, read-only edits, or non-owner deletions/shares).
- **Security & Validation:** All saved and imported HTML passes through strict server-side sanitization (`sanitize-html`) to prevent XSS, and inputs (titles, file extensions, sizes, permissions) are validated server-side.

## Seeded Demo Accounts (No Password Required)

Use the **Acting as** dropdown in the top-right header to test ownership and sharing flows immediately:

| Name | Email | Role | Starter Documents / Access |
| --- | --- | --- | --- |
| **Alice Okafor** | `alice@ajaia.demo` | Product Lead | Owns *Q1 Product Roadmap & Team Notes*; Viewer on *API Release Checklist* |
| **Bob Mensah** | `bob@ajaia.demo` | Full Stack Engineer | Owns *API Release Checklist*; Editor on *Q1 Product Roadmap & Team Notes* |
| **Carol Adeyemi** | `carol@ajaia.demo` | Design Reviewer | Viewer on *Q1 Product Roadmap & Team Notes* (read-only banner enforced) |

## Local Setup & Run Instructions

### Prerequisites
- Node.js 20+ and npm

### 1. Install & Run Locally (Zero External Setup)
By default, if Supabase environment variables are not set, the app automatically uses a local JSON file store (`.data/store.json`) seeded with starter users, documents, and shares.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 2. Run Automated Tests

```bash
npm test
```

The Vitest suite (`tests/document-service.test.ts`) verifies:
- Rich-text creation, editing, HTML sanitization, and persistence across store reloads
- Owner / Editor / Viewer / Unauthorized RBAC enforcement and share revocation
- `.md` and `.txt` file import conversion, XSS escaping, and rejection of unsupported/empty/oversized uploads
- Empty-title validation and cascade cleanup on document deletion

### 3. Production Setup with Supabase Postgres (Optional / Vercel)
1. Create a free Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
2. Copy `.env.example` to `.env.local` (or add to Vercel Environment Variables):
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
3. Run `npm run build && npm start` (or deploy directly to Vercel).

## Supported File Types & Limits
- **Allowed extensions:** `.txt`, `.md`, `.docx`
- **Maximum file size:** `2 MB`
- **Behavior:** Uploaded files are parsed server-side (`marked` for Markdown, `mammoth` for `.docx`, HTML-escaped paragraphs for `.txt`), sanitized, and saved as a brand-new editable document linked to the active user as owner.

## Project Structure

```text
src/
  app/
    api/
      users/route.ts               # GET seeded workspace users
      documents/route.ts           # GET workspace (owned + shared), POST create
      documents/upload/route.ts    # POST .txt / .md / .docx import
      documents/[id]/route.ts      # GET / PATCH / DELETE single document
      documents/[id]/shares/route.ts # POST grant/update share, DELETE revoke
    doc/[id]/page.tsx              # Document editor, autosave, export, share modal
    page.tsx                       # Workspace dashboard (Owned vs Shared + Upload)
  components/
    RichTextEditor.tsx             # Tiptap toolbar + editor + Viewer read-only guard
    ShareModal.tsx                 # Owner share management UI
    TopNav.tsx                     # Brand + 1-click Demo User Switcher
    UserContext.tsx                # Active user persistence & x-user-id fetch helper
  lib/
    types.ts                       # Domain models & AppError
    seed.ts                        # Seeded demo users, docs, and shares
    sanitize.ts                    # Strict server-side HTML sanitization
    file-import.ts                 # Validated .txt / .md / .docx -> HTML converter
    storage.ts                     # DocumentStore interface (Supabase + Local JSON)
    service.ts                     # Business logic & RBAC enforcement
supabase/
  schema.sql                       # Postgres tables + seed data
tests/
  document-service.test.ts         # Automated Vitest suite
```
