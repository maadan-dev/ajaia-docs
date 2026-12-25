import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { createSeedDocuments, createSeedShares, SEED_USERS } from "./seed";
import { DocumentRecord, DocumentShare, SharePermission, User } from "./types";

export interface DocumentStore {
  readonly mode: "supabase" | "local-file";
  listUsers(): Promise<User[]>;
  getUserById(userId: string): Promise<User | null>;
  listDocuments(): Promise<DocumentRecord[]>;
  getDocumentById(docId: string): Promise<DocumentRecord | null>;
  createDocument(input: {
    title: string;
    contentHtml: string;
    ownerId: string;
    sourceFilename?: string | null;
  }): Promise<DocumentRecord>;
  updateDocument(
    docId: string,
    patch: { title?: string; contentHtml?: string }
  ): Promise<DocumentRecord | null>;
  deleteDocument(docId: string): Promise<boolean>;
  listSharesForDocument(docId: string): Promise<DocumentShare[]>;
  listSharesForUser(userId: string): Promise<DocumentShare[]>;
  listAllShares(): Promise<DocumentShare[]>;
  upsertShare(
    docId: string,
    sharedWithUserId: string,
    permission: SharePermission
  ): Promise<DocumentShare>;
  deleteShare(docId: string, sharedWithUserId: string): Promise<boolean>;
}

interface LocalStoreData {
  users: User[];
  documents: DocumentRecord[];
  shares: DocumentShare[];
}

/**
 * Zero-config JSON file persistence for local development and automated tests.
 * Automatically seeds starter users, documents, and sharing links on first run.
 */
export class LocalFileDocumentStore implements DocumentStore {
  readonly mode = "local-file" as const;
  private readonly filePath: string;

  constructor(filePath?: string) {
    if (filePath) {
      this.filePath = filePath;
    } else if (process.env.VERCEL) {
      this.filePath = path.join("/tmp", "ajaia-docs", "store.json");
    } else {
      this.filePath = path.join(process.cwd(), ".data", "store.json");
    }
  }

  private ensureStore(): LocalStoreData {
    if (!fs.existsSync(this.filePath)) {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const now = new Date().toISOString();
      const initial: LocalStoreData = {
        users: SEED_USERS,
        documents: createSeedDocuments(now),
        shares: createSeedShares(now),
      };
      this.writeStore(initial);
      return initial;
    }

    const raw = fs.readFileSync(this.filePath, "utf-8");
    return JSON.parse(raw) as LocalStoreData;
  }

  private writeStore(data: LocalStoreData): void {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tempPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tempPath, this.filePath);
  }

  async listUsers(): Promise<User[]> {
    return this.ensureStore().users;
  }

  async getUserById(userId: string): Promise<User | null> {
    return this.ensureStore().users.find((u) => u.id === userId) ?? null;
  }

  async listDocuments(): Promise<DocumentRecord[]> {
    return this.ensureStore().documents;
  }

  async getDocumentById(docId: string): Promise<DocumentRecord | null> {
    return this.ensureStore().documents.find((d) => d.id === docId) ?? null;
  }

  async createDocument(input: {
    title: string;
    contentHtml: string;
    ownerId: string;
    sourceFilename?: string | null;
  }): Promise<DocumentRecord> {
    const data = this.ensureStore();
    const now = new Date().toISOString();
    const record: DocumentRecord = {
      id: `doc-${randomUUID().slice(0, 12)}`,
      title: input.title,
      contentHtml: input.contentHtml,
      ownerId: input.ownerId,
      sourceFilename: input.sourceFilename ?? null,
      createdAt: now,
      updatedAt: now,
    };
    data.documents.unshift(record);
    this.writeStore(data);
    return record;
  }

  async updateDocument(
    docId: string,
    patch: { title?: string; contentHtml?: string }
  ): Promise<DocumentRecord | null> {
    const data = this.ensureStore();
    const idx = data.documents.findIndex((d) => d.id === docId);
    if (idx === -1) return null;

    const current = data.documents[idx];
    const updated: DocumentRecord = {
      ...current,
      title: patch.title !== undefined ? patch.title : current.title,
      contentHtml: patch.contentHtml !== undefined ? patch.contentHtml : current.contentHtml,
      updatedAt: new Date().toISOString(),
    };
    data.documents[idx] = updated;
    this.writeStore(data);
    return updated;
  }

  async deleteDocument(docId: string): Promise<boolean> {
    const data = this.ensureStore();
    const before = data.documents.length;
    data.documents = data.documents.filter((d) => d.id !== docId);
    if (data.documents.length === before) return false;

    data.shares = data.shares.filter((s) => s.documentId !== docId);
    this.writeStore(data);
    return true;
  }

  async listSharesForDocument(docId: string): Promise<DocumentShare[]> {
    return this.ensureStore().shares.filter((s) => s.documentId === docId);
  }

  async listSharesForUser(userId: string): Promise<DocumentShare[]> {
    return this.ensureStore().shares.filter((s) => s.sharedWithUserId === userId);
  }

  async listAllShares(): Promise<DocumentShare[]> {
    return this.ensureStore().shares;
  }

  async upsertShare(
    docId: string,
    sharedWithUserId: string,
    permission: SharePermission
  ): Promise<DocumentShare> {
    const data = this.ensureStore();
    const existingIdx = data.shares.findIndex(
      (s) => s.documentId === docId && s.sharedWithUserId === sharedWithUserId
    );
    const now = new Date().toISOString();

    if (existingIdx !== -1) {
      data.shares[existingIdx] = {
        ...data.shares[existingIdx],
        permission,
      };
      this.writeStore(data);
      return data.shares[existingIdx];
    }

    const share: DocumentShare = {
      id: `share-${randomUUID().slice(0, 12)}`,
      documentId: docId,
      sharedWithUserId,
      permission,
      createdAt: now,
    };
    data.shares.push(share);
    this.writeStore(data);
    return share;
  }

  async deleteShare(docId: string, sharedWithUserId: string): Promise<boolean> {
    const data = this.ensureStore();
    const before = data.shares.length;
    data.shares = data.shares.filter(
      (s) => !(s.documentId === docId && s.sharedWithUserId === sharedWithUserId)
    );
    if (data.shares.length === before) return false;
    this.writeStore(data);
    return true;
  }
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role_label: string;
  avatar_color: string;
}

interface DocumentRow {
  id: string;
  title: string;
  content_html: string;
  owner_id: string;
  source_filename: string | null;
  created_at: string;
  updated_at: string;
}

interface ShareRow {
  id: string;
  document_id: string;
  shared_with_user_id: string;
  permission: SharePermission;
  created_at: string;
}

/**
 * Production Postgres store backed by Supabase (server-side service role client).
 */
export class SupabaseDocumentStore implements DocumentStore {
  readonly mode = "supabase" as const;
  private readonly client: SupabaseClient;

  constructor(url: string, serviceRoleKey: string) {
    this.client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private mapUser(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      roleLabel: row.role_label,
      avatarColor: row.avatar_color,
    };
  }

  private mapDocument(row: DocumentRow): DocumentRecord {
    return {
      id: row.id,
      title: row.title,
      contentHtml: row.content_html,
      ownerId: row.owner_id,
      sourceFilename: row.source_filename,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapShare(row: ShareRow): DocumentShare {
    return {
      id: row.id,
      documentId: row.document_id,
      sharedWithUserId: row.shared_with_user_id,
      permission: row.permission,
      createdAt: row.created_at,
    };
  }

  async listUsers(): Promise<User[]> {
    const { data, error } = await this.client.from("users").select("*").order("id");
    if (error) throw new Error(`Supabase listUsers failed: ${error.message}`);
    return (data as UserRow[]).map((r) => this.mapUser(r));
  }

  async getUserById(userId: string): Promise<User | null> {
    const { data, error } = await this.client
      .from("users")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getUserById failed: ${error.message}`);
    return data ? this.mapUser(data as UserRow) : null;
  }

  async listDocuments(): Promise<DocumentRecord[]> {
    const { data, error } = await this.client
      .from("documents")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(`Supabase listDocuments failed: ${error.message}`);
    return (data as DocumentRow[]).map((r) => this.mapDocument(r));
  }

  async getDocumentById(docId: string): Promise<DocumentRecord | null> {
    const { data, error } = await this.client
      .from("documents")
      .select("*")
      .eq("id", docId)
      .maybeSingle();
    if (error) throw new Error(`Supabase getDocumentById failed: ${error.message}`);
    return data ? this.mapDocument(data as DocumentRow) : null;
  }

  async createDocument(input: {
    title: string;
    contentHtml: string;
    ownerId: string;
    sourceFilename?: string | null;
  }): Promise<DocumentRecord> {
    const now = new Date().toISOString();
    const row: DocumentRow = {
      id: `doc-${randomUUID().slice(0, 12)}`,
      title: input.title,
      content_html: input.contentHtml,
      owner_id: input.ownerId,
      source_filename: input.sourceFilename ?? null,
      created_at: now,
      updated_at: now,
    };

    const { data, error } = await this.client.from("documents").insert(row).select("*").single();
    if (error) throw new Error(`Supabase createDocument failed: ${error.message}`);
    return this.mapDocument(data as DocumentRow);
  }

  async updateDocument(
    docId: string,
    patch: { title?: string; contentHtml?: string }
  ): Promise<DocumentRecord | null> {
    const updatePayload: Partial<DocumentRow> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.title !== undefined) updatePayload.title = patch.title;
    if (patch.contentHtml !== undefined) updatePayload.content_html = patch.contentHtml;

    const { data, error } = await this.client
      .from("documents")
      .update(updatePayload)
      .eq("id", docId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(`Supabase updateDocument failed: ${error.message}`);
    return data ? this.mapDocument(data as DocumentRow) : null;
  }

  async deleteDocument(docId: string): Promise<boolean> {
    const { data, error } = await this.client
      .from("documents")
      .delete()
      .eq("id", docId)
      .select("id");
    if (error) throw new Error(`Supabase deleteDocument failed: ${error.message}`);
    return (data?.length ?? 0) > 0;
  }

  async listSharesForDocument(docId: string): Promise<DocumentShare[]> {
    const { data, error } = await this.client
      .from("document_shares")
      .select("*")
      .eq("document_id", docId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(`Supabase listSharesForDocument failed: ${error.message}`);
    return (data as ShareRow[]).map((r) => this.mapShare(r));
  }

  async listSharesForUser(userId: string): Promise<DocumentShare[]> {
    const { data, error } = await this.client
      .from("document_shares")
      .select("*")
      .eq("shared_with_user_id", userId);
    if (error) throw new Error(`Supabase listSharesForUser failed: ${error.message}`);
    return (data as ShareRow[]).map((r) => this.mapShare(r));
  }

  async listAllShares(): Promise<DocumentShare[]> {
    const { data, error } = await this.client.from("document_shares").select("*");
    if (error) throw new Error(`Supabase listAllShares failed: ${error.message}`);
    return (data as ShareRow[]).map((r) => this.mapShare(r));
  }

  async upsertShare(
    docId: string,
    sharedWithUserId: string,
    permission: SharePermission
  ): Promise<DocumentShare> {
    const { data: existing } = await this.client
      .from("document_shares")
      .select("*")
      .eq("document_id", docId)
      .eq("shared_with_user_id", sharedWithUserId)
      .maybeSingle();

    if (existing) {
      const { data, error } = await this.client
        .from("document_shares")
        .update({ permission })
        .eq("id", (existing as ShareRow).id)
        .select("*")
        .single();
      if (error) throw new Error(`Supabase updateShare failed: ${error.message}`);
      return this.mapShare(data as ShareRow);
    }

    const row: ShareRow = {
      id: `share-${randomUUID().slice(0, 12)}`,
      document_id: docId,
      shared_with_user_id: sharedWithUserId,
      permission,
      created_at: new Date().toISOString(),
    };
    const { data, error } = await this.client
      .from("document_shares")
      .insert(row)
      .select("*")
      .single();
    if (error) throw new Error(`Supabase insertShare failed: ${error.message}`);
    return this.mapShare(data as ShareRow);
  }

  async deleteShare(docId: string, sharedWithUserId: string): Promise<boolean> {
    const { data, error } = await this.client
      .from("document_shares")
      .delete()
      .eq("document_id", docId)
      .eq("shared_with_user_id", sharedWithUserId)
      .select("id");
    if (error) throw new Error(`Supabase deleteShare failed: ${error.message}`);
    return (data?.length ?? 0) > 0;
  }
}

let cachedStore: DocumentStore | null = null;

export function getDocumentStore(): DocumentStore {
  if (cachedStore) return cachedStore;

  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (url && key) {
    cachedStore = new SupabaseDocumentStore(url, key);
  } else {
    cachedStore = new LocalFileDocumentStore();
  }

  return cachedStore;
}
