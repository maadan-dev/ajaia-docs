-- Run this SQL once in your Supabase SQL Editor to create the schema and seeded demo users.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role_label TEXT NOT NULL,
  avatar_color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content_html TEXT NOT NULL DEFAULT '<p></p>',
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_filename TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS document_shares (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  shared_with_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL CHECK (permission IN ('viewer', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(document_id, shared_with_user_id)
);

CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS idx_shares_doc ON document_shares(document_id);

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;

-- Seed 3 demo accounts so reviewers can switch users and test sharing immediately.
INSERT INTO users (id, name, email, role_label, avatar_color) VALUES
  ('user-alice', 'Alice Okafor', 'alice@ajaia.demo', 'Product Lead', '#2563eb'),
  ('user-bob', 'Bob Mensah', 'bob@ajaia.demo', 'Full Stack Engineer', '#059669'),
  ('user-carol', 'Carol Adeyemi', 'carol@ajaia.demo', 'Design Reviewer', '#7c3aed')
ON CONFLICT (id) DO NOTHING;

-- Seed 2 starter documents so the workspace isn't empty on first load.
INSERT INTO documents (id, title, content_html, owner_id, source_filename) VALUES
  (
    'doc-welcome-brief',
    'Q1 Product Roadmap & Team Notes',
    '<h1>Q1 Product Roadmap</h1><p>Welcome to <strong>Ajaia Docs</strong> — a lightweight collaborative document workspace built for fast team alignment.</p><h2>Key Priorities</h2><ul><li>Ship core rich-text editing with <em>formatting</em>, <u>underline</u>, headings, and lists.</li><li>Support importing <strong>.txt</strong>, <strong>.md</strong>, and <strong>.docx</strong> drafts directly into editable documents.</li><li>Provide clear <strong>Owner</strong>, <strong>Editor</strong>, and <strong>Viewer</strong> sharing controls.</li></ul><h2>Try the Sharing Flow</h2><ol><li>Click <strong>Share</strong> in the top right to manage collaborators.</li><li>Use the <strong>Demo User Switcher</strong> in the header to switch between Alice, Bob, and Carol.</li></ol>',
    'user-alice',
    NULL
  ),
  (
    'doc-eng-checklist',
    'API Release Checklist',
    '<h1>API Release Checklist</h1><p>Pre-deployment verification steps maintained by Engineering.</p><ul><li>Verify input validation and HTML sanitization on save and file import.</li><li>Confirm <strong>Viewer</strong> permissions block edits while <strong>Editor</strong> permissions allow updates.</li><li>Run automated Vitest suite before merging to main.</li></ul>',
    'user-bob',
    NULL
  )
ON CONFLICT (id) DO NOTHING;

-- Seed initial shares so "Shared with me" is immediately demonstrable.
INSERT INTO document_shares (id, document_id, shared_with_user_id, permission) VALUES
  ('share-alice-to-bob', 'doc-welcome-brief', 'user-bob', 'editor'),
  ('share-alice-to-carol', 'doc-welcome-brief', 'user-carol', 'viewer'),
  ('share-bob-to-alice', 'doc-eng-checklist', 'user-alice', 'viewer')
ON CONFLICT (document_id, shared_with_user_id) DO NOTHING;
