import { parseUploadedDocument } from "./file-import";
import { extractExcerpt, sanitizeDocumentHtml } from "./sanitize";
import { DocumentStore, getDocumentStore } from "./storage";
import {
  AppError,
  DocumentDetail,
  DocumentSummary,
  ShareEntryView,
  SharePermission,
  User,
  WorkspaceListing,
} from "./types";

const MAX_TITLE_LENGTH = 200;

function validateTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new AppError(400, "INVALID_TITLE", "Document title cannot be empty.");
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw new AppError(
      400,
      "TITLE_TOO_LONG",
      `Document title must be ${MAX_TITLE_LENGTH} characters or fewer.`
    );
  }
  return trimmed;
}

export class DocumentService {
  private readonly store: DocumentStore;

  constructor(store?: DocumentStore) {
    this.store = store ?? getDocumentStore();
  }

  private async requireUser(userId: string): Promise<User> {
    const user = await this.store.getUserById(userId);
    if (!user) {
      throw new AppError(401, "INVALID_USER", "Unknown user session. Please select a valid user.");
    }
    return user;
  }

  async listUsers(): Promise<User[]> {
    return this.store.listUsers();
  }

  async listWorkspace(userId: string): Promise<WorkspaceListing> {
    const currentUser = await this.requireUser(userId);
    const [users, allDocs, allShares] = await Promise.all([
      this.store.listUsers(),
      this.store.listDocuments(),
      this.store.listAllShares(),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const shareCountByDoc = new Map<string, number>();
    const userShareByDoc = new Map<string, SharePermission>();

    for (const share of allShares) {
      shareCountByDoc.set(share.documentId, (shareCountByDoc.get(share.documentId) ?? 0) + 1);
      if (share.sharedWithUserId === userId) {
        userShareByDoc.set(share.documentId, share.permission);
      }
    }

    const owned: DocumentSummary[] = [];
    const shared: DocumentSummary[] = [];

    const sortedDocs = [...allDocs].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    for (const doc of sortedDocs) {
      const owner = userMap.get(doc.ownerId);
      if (!owner) continue;

      if (doc.ownerId === userId) {
        owned.push({
          id: doc.id,
          title: doc.title,
          excerpt: extractExcerpt(doc.contentHtml),
          owner,
          accessRole: "owner",
          sourceFilename: doc.sourceFilename,
          shareCount: shareCountByDoc.get(doc.id) ?? 0,
          createdAt: doc.createdAt,
          updatedAt: doc.updatedAt,
        });
      } else {
        const perm = userShareByDoc.get(doc.id);
        if (perm) {
          shared.push({
            id: doc.id,
            title: doc.title,
            excerpt: extractExcerpt(doc.contentHtml),
            owner,
            accessRole: perm,
            sourceFilename: doc.sourceFilename,
            shareCount: shareCountByDoc.get(doc.id) ?? 0,
            createdAt: doc.createdAt,
            updatedAt: doc.updatedAt,
          });
        }
      }
    }

    return {
      currentUser,
      storageMode: this.store.mode,
      owned,
      shared,
    };
  }

  async getDocument(userId: string, docId: string): Promise<DocumentDetail> {
    await this.requireUser(userId);
    const doc = await this.store.getDocumentById(docId);
    if (!doc) {
      throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found.");
    }

    const [users, docShares] = await Promise.all([
      this.store.listUsers(),
      this.store.listSharesForDocument(docId),
    ]);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const owner = userMap.get(doc.ownerId);
    if (!owner) {
      throw new AppError(500, "OWNER_MISSING", "Document owner record is missing.");
    }

    const isOwner = doc.ownerId === userId;
    const shareRecord = docShares.find((s) => s.sharedWithUserId === userId);

    if (!isOwner && !shareRecord) {
      throw new AppError(403, "FORBIDDEN", "You do not have access to this document.");
    }

    const accessRole: "owner" | SharePermission = isOwner ? "owner" : shareRecord!.permission;
    const shareViews: ShareEntryView[] = docShares
      .map((s) => {
        const sharedUser = userMap.get(s.sharedWithUserId);
        if (!sharedUser) return null;
        return {
          id: s.id,
          user: sharedUser,
          permission: s.permission,
          createdAt: s.createdAt,
        };
      })
      .filter((v): v is ShareEntryView => v !== null);

    return {
      id: doc.id,
      title: doc.title,
      contentHtml: doc.contentHtml,
      owner,
      accessRole,
      canEdit: accessRole === "owner" || accessRole === "editor",
      canManageShares: isOwner,
      sourceFilename: doc.sourceFilename,
      shares: shareViews,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  async createDocument(
    userId: string,
    input: { title?: string; contentHtml?: string }
  ): Promise<DocumentDetail> {
    await this.requireUser(userId);
    const title = validateTitle(input.title ?? "Untitled Document");
    const contentHtml = sanitizeDocumentHtml(input.contentHtml ?? "<p></p>");

    const created = await this.store.createDocument({
      title,
      contentHtml,
      ownerId: userId,
    });
    return this.getDocument(userId, created.id);
  }

  async importDocumentFromFile(
    userId: string,
    filename: string,
    buffer: Buffer
  ): Promise<DocumentDetail> {
    await this.requireUser(userId);
    const parsed = await parseUploadedDocument(filename, buffer);

    const created = await this.store.createDocument({
      title: validateTitle(parsed.title),
      contentHtml: parsed.contentHtml,
      ownerId: userId,
      sourceFilename: parsed.sourceFilename,
    });
    return this.getDocument(userId, created.id);
  }

  async updateDocument(
    userId: string,
    docId: string,
    patch: { title?: string; contentHtml?: string }
  ): Promise<DocumentDetail> {
    const existing = await this.getDocument(userId, docId);
    if (!existing.canEdit) {
      throw new AppError(
        403,
        "READ_ONLY",
        "You only have Viewer access to this document and cannot edit it."
      );
    }

    const sanitizedPatch: { title?: string; contentHtml?: string } = {};
    if (patch.title !== undefined) {
      sanitizedPatch.title = validateTitle(patch.title);
    }
    if (patch.contentHtml !== undefined) {
      sanitizedPatch.contentHtml = sanitizeDocumentHtml(patch.contentHtml);
    }

    if (sanitizedPatch.title === undefined && sanitizedPatch.contentHtml === undefined) {
      throw new AppError(400, "EMPTY_UPDATE", "Provide a title or contentHtml field to update.");
    }

    await this.store.updateDocument(docId, sanitizedPatch);
    return this.getDocument(userId, docId);
  }

  async deleteDocument(userId: string, docId: string): Promise<void> {
    const existing = await this.getDocument(userId, docId);
    if (!existing.canManageShares) {
      throw new AppError(403, "OWNER_ONLY", "Only the document owner can delete this document.");
    }
    await this.store.deleteDocument(docId);
  }

  async shareDocument(
    userId: string,
    docId: string,
    targetUserId: string,
    permission: SharePermission
  ): Promise<DocumentDetail> {
    const existing = await this.getDocument(userId, docId);
    if (!existing.canManageShares) {
      throw new AppError(403, "OWNER_ONLY", "Only the document owner can manage sharing.");
    }

    if (permission !== "viewer" && permission !== "editor") {
      throw new AppError(400, "INVALID_PERMISSION", "Permission must be 'viewer' or 'editor'.");
    }

    if (targetUserId === userId) {
      throw new AppError(400, "CANNOT_SHARE_SELF", "You already own this document.");
    }

    const targetUser = await this.store.getUserById(targetUserId);
    if (!targetUser) {
      throw new AppError(404, "TARGET_USER_NOT_FOUND", "Selected collaborator does not exist.");
    }

    await this.store.upsertShare(docId, targetUserId, permission);
    return this.getDocument(userId, docId);
  }

  async revokeShare(userId: string, docId: string, targetUserId: string): Promise<DocumentDetail> {
    const existing = await this.getDocument(userId, docId);
    if (!existing.canManageShares) {
      throw new AppError(403, "OWNER_ONLY", "Only the document owner can revoke access.");
    }

    await this.store.deleteShare(docId, targetUserId);
    return this.getDocument(userId, docId);
  }
}
