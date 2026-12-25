import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES } from "@/lib/file-import";
import { DocumentService } from "@/lib/service";
import { LocalFileDocumentStore } from "@/lib/storage";
import { AppError } from "@/lib/types";

describe("Ajaia Docs — DocumentService, Persistence, Sharing, and File Import", () => {
  let tempDir: string;
  let storePath: string;
  let service: DocumentService;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ajaia-docs-test-"));
    storePath = path.join(tempDir, "store.json");
    service = new DocumentService(new LocalFileDocumentStore(storePath));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("creates, edits, sanitizes rich HTML, and persists across store reloads", async () => {
    const created = await service.createDocument("user-alice", {
      title: "Sprint Spec",
      contentHtml:
        "<h1>Sprint Goals</h1><p>Ship <strong>bold</strong>, <em>italic</em>, and <u>underlined</u> text.</p><script>alert('xss')</script>",
    });

    expect(created.title).toBe("Sprint Spec");
    expect(created.contentHtml).toContain("<strong>bold</strong>");
    expect(created.contentHtml).toContain("<u>underlined</u>");
    expect(created.contentHtml).not.toContain("<script>");

    await service.updateDocument("user-alice", created.id, {
      title: "Sprint Spec v2",
      contentHtml: "<h2>Updated Scope</h2><ul><li>Item A</li><li>Item B</li></ul>",
    });

    // Reload from disk using a fresh store & service instance to verify durability
    const reloadedService = new DocumentService(new LocalFileDocumentStore(storePath));
    const reloaded = await reloadedService.getDocument("user-alice", created.id);
    expect(reloaded.title).toBe("Sprint Spec v2");
    expect(reloaded.contentHtml).toContain("<ul><li>Item A</li><li>Item B</li></ul>");

    const workspace = await reloadedService.listWorkspace("user-alice");
    const summary = workspace.owned.find((d) => d.id === created.id);
    expect(summary?.excerpt).toBe("Updated Scope Item A Item B");
  });

  it("enforces owner, editor, viewer, and unauthorized sharing permissions", async () => {
    const doc = await service.createDocument("user-alice", {
      title: "Private Architecture Draft",
      contentHtml: "<p>Initial draft</p>",
    });

    // Carol has no access initially
    await expect(service.getDocument("user-carol", doc.id)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });

    // Alice shares with Carol as Viewer
    await service.shareDocument("user-alice", doc.id, "user-carol", "viewer");

    const carolWorkspace = await service.listWorkspace("user-carol");
    expect(carolWorkspace.shared.some((d) => d.id === doc.id && d.accessRole === "viewer")).toBe(
      true
    );

    // Carol can read, but cannot edit
    const carolView = await service.getDocument("user-carol", doc.id);
    expect(carolView.canEdit).toBe(false);
    await expect(
      service.updateDocument("user-carol", doc.id, { contentHtml: "<p>Unauthorized edit</p>" })
    ).rejects.toMatchObject({ status: 403, code: "READ_ONLY" });

    // Alice upgrades Carol to Editor
    await service.shareDocument("user-alice", doc.id, "user-carol", "editor");
    const editedByCarol = await service.updateDocument("user-carol", doc.id, {
      contentHtml: "<p>Edited by collaborator</p>",
    });
    expect(editedByCarol.contentHtml).toContain("Edited by collaborator");

    // Editor still cannot delete or manage shares (owner only)
    await expect(service.deleteDocument("user-carol", doc.id)).rejects.toMatchObject({
      status: 403,
      code: "OWNER_ONLY",
    });
    await expect(
      service.shareDocument("user-carol", doc.id, "user-bob", "viewer")
    ).rejects.toMatchObject({ status: 403, code: "OWNER_ONLY" });

    // Owner revokes Carol's access
    await service.revokeShare("user-alice", doc.id, "user-carol");
    await expect(service.getDocument("user-carol", doc.id)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN",
    });
  });

  it("imports .md and .txt files into sanitized editable documents and rejects invalid uploads", async () => {
    const mdBuffer = Buffer.from(
      "# Launch Plan\n\n- Confirm **rich text**\n- Verify *file import*\n\n<script>bad()</script>",
      "utf-8"
    );
    const mdDoc = await service.importDocumentFromFile("user-bob", "q2_launch-plan.md", mdBuffer);

    expect(mdDoc.title).toBe("q2 launch plan");
    expect(mdDoc.sourceFilename).toBe("q2_launch-plan.md");
    expect(mdDoc.contentHtml).toContain("<h1>Launch Plan</h1>");
    expect(mdDoc.contentHtml).toContain("<strong>rich text</strong>");
    expect(mdDoc.contentHtml).not.toContain("<script>");

    const txtBuffer = Buffer.from("Line one\nLine two\n\n<img src=x onerror=alert(1)>", "utf-8");
    const txtDoc = await service.importDocumentFromFile("user-bob", "notes.txt", txtBuffer);
    expect(txtDoc.title).toBe("notes");
    expect(txtDoc.contentHtml).toContain("<p>Line one<br />Line two</p>");
    expect(txtDoc.contentHtml).not.toContain("<img");
    expect(txtDoc.contentHtml).toContain("&lt;img");

    // Reject unsupported extension
    await expect(
      service.importDocumentFromFile("user-bob", "slides.pdf", Buffer.from("fake pdf"))
    ).rejects.toBeInstanceOf(AppError);

    // Reject empty file
    await expect(
      service.importDocumentFromFile("user-bob", "empty.txt", Buffer.alloc(0))
    ).rejects.toMatchObject({ status: 400, code: "EMPTY_FILE" });

    // Reject oversized file (> 2 MB)
    await expect(
      service.importDocumentFromFile(
        "user-bob",
        "huge.txt",
        Buffer.alloc(MAX_UPLOAD_BYTES + 1, "a")
      )
    ).rejects.toMatchObject({ status: 400, code: "FILE_TOO_LARGE" });
  });

  it("validates empty titles and removes shares when owner deletes a document", async () => {
    await expect(
      service.createDocument("user-alice", { title: "   " })
    ).rejects.toMatchObject({ status: 400, code: "INVALID_TITLE" });

    const doc = await service.createDocument("user-alice", { title: "Temp Memo" });
    await service.shareDocument("user-alice", doc.id, "user-bob", "editor");
    await service.deleteDocument("user-alice", doc.id);

    await expect(service.getDocument("user-alice", doc.id)).rejects.toMatchObject({
      status: 404,
      code: "DOCUMENT_NOT_FOUND",
    });
    const bobWorkspace = await service.listWorkspace("user-bob");
    expect(bobWorkspace.shared.some((d) => d.id === doc.id)).toBe(false);
  });
});
