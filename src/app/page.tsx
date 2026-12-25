"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  FileText,
  Users,
  Trash2,
  Search,
  Database,
  Clock,
  FileUp,
  Lock,
  Pencil,
} from "lucide-react";
import { useUser } from "@/components/UserContext";
import { DocumentSummary, WorkspaceListing } from "@/lib/types";

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function WorkspaceDashboardPage() {
  const router = useRouter();
  const { currentUser, apiFetch } = useUser();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [workspace, setWorkspace] = useState<WorkspaceListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/documents");
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Could not load workspace documents.");
      } else {
        setWorkspace(data as WorkspaceListing);
      }
    } catch {
      setError("Network error while loading workspace.");
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace, currentUser.id]);

  async function handleCreateBlank() {
    setCreating(true);
    setError(null);
    try {
      const res = await apiFetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled Document" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Failed to create document.");
      } else if (data?.document?.id) {
        router.push(`/doc/${data.document.id}`);
      }
    } catch {
      setError("Network error while creating document.");
    } finally {
      setCreating(false);
    }
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await apiFetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Could not import file.");
      } else if (data?.document?.id) {
        router.push(`/doc/${data.document.id}`);
      }
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(e: React.MouseEvent, docId: string, title: string) {
    e.preventDefault();
    e.stopPropagation();

    if (!window.confirm(`Delete "${title}" permanently?`)) return;

    try {
      const res = await apiFetch(`/api/documents/${docId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error?.message || "Failed to delete document.");
      } else {
        await loadWorkspace();
      }
    } catch {
      setError("Network error while deleting document.");
    }
  }

  const filterDocs = (docs: DocumentSummary[]) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.excerpt.toLowerCase().includes(q) ||
        d.owner.name.toLowerCase().includes(q)
    );
  };

  const ownedDocs = filterDocs(workspace?.owned ?? []);
  const sharedDocs = filterDocs(workspace?.shared ?? []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Hero / Action bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {currentUser.name.split(" ")[0]}&apos;s Workspace
            </h1>
            {workspace && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                <Database className="h-3 w-3 text-blue-600" />
                {workspace.storageMode === "supabase" ? "Supabase Postgres" : "Local JSON Store"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Create rich-text documents, import <strong>.txt</strong>, <strong>.md</strong>, or{" "}
            <strong>.docx</strong> files (max 2 MB), and test sharing via the user switcher above.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.docx"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-slate-500" />
            {uploading ? "Importing…" : "Import File"}
          </button>

          <button
            type="button"
            disabled={creating}
            onClick={handleCreateBlank}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {creating ? "Creating…" : "New Document"}
          </button>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-4 cursor-pointer text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search owned and shared documents…"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <p className="text-xs text-slate-400">
          Supported imports: <code className="rounded bg-slate-100 px-1 py-0.5">.txt</code>{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5">.md</code>{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5">.docx</code> (max 2 MB)
        </p>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {/* Section 1: Owned by me */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                  Owned by me
                </h2>
                <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-600">
                  {ownedDocs.length}
                </span>
              </div>
            </div>

            {ownedDocs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No documents owned by {currentUser.name.split(" ")[0]} yet.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create a new document or import a .txt, .md, or .docx file to get started.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ownedDocs.map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/doc/${doc.id}`}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-blue-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-blue-700">
                          {doc.title}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, doc.id, doc.title)}
                          title="Delete document"
                          aria-label={`Delete ${doc.title}`}
                          className="cursor-pointer rounded-md p-1 text-slate-400 opacity-70 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {doc.excerpt}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                          Owner
                        </span>
                        {doc.shareCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Users className="h-3 w-3" />
                            Shared ({doc.shareCount})
                          </span>
                        )}
                        {doc.sourceFilename && (
                          <span
                            title={`Imported from ${doc.sourceFilename}`}
                            className="inline-flex items-center gap-1 text-slate-400"
                          >
                            <FileUp className="h-3 w-3" />
                            Imported
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatRelativeTime(doc.updatedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Shared with me */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                Shared with me
              </h2>
              <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {sharedDocs.length}
              </span>
            </div>

            {sharedDocs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-8 text-center">
                <p className="text-sm text-slate-600">
                  No documents have been shared with {currentUser.name.split(" ")[0]} yet.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Switch to another user in the header and click <strong>Share</strong> inside any
                  document to grant access.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {sharedDocs.map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/doc/${doc.id}`}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-emerald-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-emerald-700">
                          {doc.title}
                        </h3>
                        {doc.accessRole === "editor" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                            <Pencil className="h-2.5 w-2.5" />
                            Can edit
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                            <Lock className="h-2.5 w-2.5" />
                            View only
                          </span>
                        )}
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {doc.excerpt}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                          style={{ backgroundColor: doc.owner.avatarColor }}
                        >
                          {doc.owner.name.charAt(0)}
                        </span>
                        Owner: <strong className="font-medium text-slate-700">{doc.owner.name}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatRelativeTime(doc.updatedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
