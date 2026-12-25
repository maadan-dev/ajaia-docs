import { DocumentRecord, DocumentShare, User } from "./types";

export const SEED_USERS: User[] = [
  {
    id: "user-alice",
    name: "Alice Okafor",
    email: "alice@ajaia.demo",
    roleLabel: "Product Lead",
    avatarColor: "#2563eb",
  },
  {
    id: "user-bob",
    name: "Bob Mensah",
    email: "bob@ajaia.demo",
    roleLabel: "Full Stack Engineer",
    avatarColor: "#059669",
  },
  {
    id: "user-carol",
    name: "Carol Adeyemi",
    email: "carol@ajaia.demo",
    roleLabel: "Design Reviewer",
    avatarColor: "#7c3aed",
  },
];

export const DEFAULT_USER_ID = SEED_USERS[0].id;

export function createSeedDocuments(nowIso: string): DocumentRecord[] {
  return [
    {
      id: "doc-welcome-brief",
      title: "Q1 Product Roadmap & Team Notes",
      contentHtml:
        "<h1>Q1 Product Roadmap</h1><p>Welcome to <strong>Ajaia Docs</strong> — a lightweight collaborative document workspace built for fast team alignment.</p><h2>Key Priorities</h2><ul><li>Ship core rich-text editing with <em>formatting</em>, <u>underline</u>, headings, and lists.</li><li>Support importing <strong>.txt</strong>, <strong>.md</strong>, and <strong>.docx</strong> drafts directly into editable documents.</li><li>Provide clear <strong>Owner</strong>, <strong>Editor</strong>, and <strong>Viewer</strong> sharing controls.</li></ul><h2>Try the Sharing Flow</h2><ol><li>Click <strong>Share</strong> in the top right to manage collaborators.</li><li>Use the <strong>Demo User Switcher</strong> in the header to switch between Alice, Bob, and Carol.</li></ol>",
      ownerId: "user-alice",
      sourceFilename: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "doc-eng-checklist",
      title: "API Release Checklist",
      contentHtml:
        "<h1>API Release Checklist</h1><p>Pre-deployment verification steps maintained by Engineering.</p><ul><li>Verify input validation and HTML sanitization on save and file import.</li><li>Confirm <strong>Viewer</strong> permissions block edits while <strong>Editor</strong> permissions allow updates.</li><li>Run automated Vitest suite before merging to main.</li></ul>",
      ownerId: "user-bob",
      sourceFilename: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createSeedShares(nowIso: string): DocumentShare[] {
  return [
    {
      id: "share-alice-to-bob",
      documentId: "doc-welcome-brief",
      sharedWithUserId: "user-bob",
      permission: "editor",
      createdAt: nowIso,
    },
    {
      id: "share-alice-to-carol",
      documentId: "doc-welcome-brief",
      sharedWithUserId: "user-carol",
      permission: "viewer",
      createdAt: nowIso,
    },
    {
      id: "share-bob-to-alice",
      documentId: "doc-eng-checklist",
      sharedWithUserId: "user-alice",
      permission: "viewer",
      createdAt: nowIso,
    },
  ];
}
