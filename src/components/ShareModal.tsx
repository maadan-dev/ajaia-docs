"use client";

import React, { useState } from "react";
import { X, UserPlus, Trash2, Shield } from "lucide-react";
import { DocumentDetail, SharePermission, User } from "@/lib/types";
import { useUser } from "./UserContext";

interface ShareModalProps {
  doc: DocumentDetail;
  onClose: () => void;
  onUpdated: (updated: DocumentDetail) => void;
}

export function ShareModal({ doc, onClose, onUpdated }: ShareModalProps) {
  const { users, apiFetch } = useUser();
  const eligibleUsers: User[] = users.filter((u) => u.id !== doc.owner.id);

  const [selectedUserId, setSelectedUserId] = useState<string>(eligibleUsers[0]?.id ?? "");
  const [permission, setPermission] = useState<SharePermission>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId) return;
    setBusy(true);
    setError(null);

    try {
      const res = await apiFetch(`/api/documents/${doc.id}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: selectedUserId, permission }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Failed to share document.");
      } else if (data?.document) {
        onUpdated(data.document);
      }
    } catch {
      setError("Network error while updating sharing permissions.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(targetUserId: string, nextPermission: SharePermission) {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/documents/${doc.id}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, permission: nextPermission }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Failed to update permission.");
      } else if (data?.document) {
        onUpdated(data.document);
      }
    } catch {
      setError("Network error while updating permission.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(targetUserId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/documents/${doc.id}/shares?targetUserId=${encodeURIComponent(targetUserId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Failed to remove collaborator.");
      } else if (data?.document) {
        onUpdated(data.document);
      }
    } catch {
      setError("Network error while revoking access.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="share-modal-title" className="text-base font-semibold text-slate-900">
              Share &ldquo;{doc.title}&rdquo;
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {doc.canManageShares
                ? "Grant Editor or Viewer access to other workspace members."
                : "Only the document owner can modify sharing permissions."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {doc.canManageShares && (
            <form onSubmit={handleShare} className="flex flex-col gap-2 sm:flex-row">
              <select
                aria-label="Select collaborator"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={busy}
                className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                {eligibleUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>

              <select
                aria-label="Select permission level"
                value={permission}
                onChange={(e) => setPermission(e.target.value as SharePermission)}
                disabled={busy}
                className="h-9 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="editor">Can edit</option>
                <option value="viewer">Can view</option>
              </select>

              <button
                type="submit"
                disabled={busy || !selectedUserId}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Share
              </button>
            </form>
          )}

          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              People with access
            </h3>

            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/50">
              {/* Owner row */}
              <li className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: doc.owner.avatarColor }}
                  >
                    {doc.owner.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{doc.owner.name}</p>
                    <p className="text-xs text-slate-500">{doc.owner.email}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  <Shield className="h-3 w-3" />
                  Owner
                </span>
              </li>

              {/* Shared users */}
              {doc.shares.length === 0 ? (
                <li className="px-4 py-3 text-xs text-slate-500">
                  Not shared with anyone else yet.
                </li>
              ) : (
                doc.shares.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: entry.user.avatarColor }}
                      >
                        {entry.user.name.charAt(0)}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{entry.user.name}</p>
                        <p className="text-xs text-slate-500">{entry.user.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {doc.canManageShares ? (
                        <>
                          <select
                            aria-label={`Permission for ${entry.user.name}`}
                            value={entry.permission}
                            disabled={busy}
                            onChange={(e) =>
                              handleRoleChange(entry.user.id, e.target.value as SharePermission)
                            }
                            className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                          >
                            <option value="editor">Editor</option>
                            <option value="viewer">Viewer</option>
                          </select>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRevoke(entry.user.id)}
                            title={`Remove ${entry.user.name}`}
                            aria-label={`Remove ${entry.user.name}`}
                            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-700">
                          {entry.permission}
                        </span>
                      )}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
