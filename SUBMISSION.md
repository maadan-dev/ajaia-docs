# Ajaia LLC — AI-Native Full Stack Developer Assignment Submission

## Included Deliverables
- **Source Code:** Full Next.js + TypeScript + Tiptap + Supabase/LocalFile repository (`src/`, `supabase/`, `tests/`, config files)
- **`README.md`:** Local setup, seeded demo accounts, test commands, and Supabase production configuration
- **`ARCHITECTURE.md`:** Prioritization, data model, tradeoffs, and next-step roadmap
- **`AI_WORKFLOW.md`:** Honest breakdown of AI tool usage, judgment calls, rejected approaches, and verification
- **`VIDEO_LINK.txt`:** Public link to the 3–5 minute walkthrough video
- **`SUBMISSION.md`:** This summary checklist

## Live Deployment & Walkthrough
- **Live Product URL:** https://ajaia-docs-zeta-puce.vercel.app
- **Walkthrough Video URL:** https://www.loom.com/share/4776290bb6b84e3e8663b605d8d3270d
- **Google Drive Submission Folder:** https://drive.google.com/drive/folders/1ZPmPiAzOBKp-Bnw5IYYOhgYPK-3fj6Ai?usp=drive_link
- **GitHub Repository:** https://github.com/maadan-dev/ajaia-docs

## Seeded Test Accounts (1-Click Switcher in Top-Right Header)
No passwords required — switch users in the header dropdown to test all sharing flows:
1. **Alice Okafor** (`alice@ajaia.demo`) — Product Lead (Owner of *Q1 Product Roadmap & Team Notes*, Viewer on *API Release Checklist*)
2. **Bob Mensah** (`bob@ajaia.demo`) — Full Stack Engineer (Owner of *API Release Checklist*, Editor on *Q1 Product Roadmap & Team Notes*)
3. **Carol Adeyemi** (`carol@ajaia.demo`) — Design Reviewer (Viewer on *Q1 Product Roadmap & Team Notes*)

## Local Run Instructions
```bash
npm install
npm test       # Runs automated Vitest suite (CRUD, RBAC sharing, file import, sanitization)
npm run dev    # Starts app at http://localhost:3000 with zero-config local JSON persistence
```

## Status Summary
- **Working End-to-End:** Document creation, inline rename, rich-text formatting (Bold, Italic, Underline, H1–H3, Bullet/Numbered lists, Blockquote, Undo/Redo), debounced autosave + manual Save, persistence across reload, `.txt`/`.md`/`.docx` file import (max 2 MB) with strict validation & HTML sanitization, Owner/Editor/Viewer sharing & revocation, visual separation of Owned vs. Shared documents, Export to HTML, and automated Vitest tests.
- **Intentionally Scoped Out / Partial:** No real-time WebSocket multi-cursor sync (uses debounced + manual persistence), no full OAuth/password auth (uses seeded demo switcher with server-enforced RBAC), no inline image uploads.
- **Next With 2–4 More Hours:** Supabase Auth + Postgres RLS, document version history snapshots, optimistic locking (`version` checks for concurrent edits), and real-time presence indicators.
