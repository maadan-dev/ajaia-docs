export type SharePermission = "viewer" | "editor";

export interface User {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  avatarColor: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  contentHtml: string;
  ownerId: string;
  sourceFilename: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentShare {
  id: string;
  documentId: string;
  sharedWithUserId: string;
  permission: SharePermission;
  createdAt: string;
}

export interface ShareEntryView {
  id: string;
  user: User;
  permission: SharePermission;
  createdAt: string;
}

export interface DocumentSummary {
  id: string;
  title: string;
  excerpt: string;
  owner: User;
  accessRole: "owner" | SharePermission;
  sourceFilename: string | null;
  shareCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetail {
  id: string;
  title: string;
  contentHtml: string;
  owner: User;
  accessRole: "owner" | SharePermission;
  canEdit: boolean;
  canManageShares: boolean;
  sourceFilename: string | null;
  shares: ShareEntryView[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceListing {
  currentUser: User;
  storageMode: "supabase" | "local-file";
  owned: DocumentSummary[];
  shared: DocumentSummary[];
}

export class AppError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
