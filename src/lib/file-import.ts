import mammoth from "mammoth";
import { marked } from "marked";
import { sanitizeDocumentHtml } from "./sanitize";
import { AppError } from "./types";

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export interface ParsedImportResult {
  title: string;
  contentHtml: string;
  sourceFilename: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf(".");
  if (dotIndex === -1) return "";
  return filename.slice(dotIndex).toLowerCase();
}

export function deriveTitleFromFilename(filename: string): string {
  const base = filename.replace(/\.[^/.]+$/, "");
  const cleaned = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 160) || "Imported Document";
}

function plainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "<p></p>";

  const paragraphs = normalized.split(/\n{2,}/);
  return paragraphs
    .map((para) => {
      const lines = para.split("\n").map(escapeHtml).join("<br />");
      return `<p>${lines}</p>`;
    })
    .join("");
}

/**
 * Validates and converts an uploaded .txt, .md, or .docx buffer into
 * sanitized HTML ready for the Tiptap rich-text editor.
 */
export async function parseUploadedDocument(
  filename: string,
  buffer: Buffer
): Promise<ParsedImportResult> {
  const safeFilename = filename.trim();
  if (!safeFilename) {
    throw new AppError(400, "INVALID_FILENAME", "Uploaded file must have a valid filename.");
  }

  const ext = getExtension(safeFilename);
  if (!SUPPORTED_EXTENSIONS.includes(ext as SupportedExtension)) {
    throw new AppError(
      400,
      "UNSUPPORTED_FILE_TYPE",
      `Unsupported file type "${ext || "unknown"}". Supported formats: ${SUPPORTED_EXTENSIONS.join(", ")}.`
    );
  }

  if (buffer.length === 0) {
    throw new AppError(400, "EMPTY_FILE", "The uploaded file is empty.");
  }

  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new AppError(
      400,
      "FILE_TOO_LARGE",
      "File exceeds the 2 MB upload limit. Please upload a smaller document."
    );
  }

  let rawHtml = "";

  if (ext === ".txt") {
    rawHtml = plainTextToHtml(buffer.toString("utf-8"));
  } else if (ext === ".md") {
    const markdown = buffer.toString("utf-8");
    const parsed = await marked.parse(markdown, { gfm: true, breaks: true });
    rawHtml = typeof parsed === "string" ? parsed : "";
  } else if (ext === ".docx") {
    try {
      const result = await mammoth.convertToHtml({ buffer });
      rawHtml = result.value;
    } catch {
      throw new AppError(
        400,
        "DOCX_PARSE_ERROR",
        "Could not parse this .docx file. Please make sure it is a valid Word document."
      );
    }
  }

  return {
    title: deriveTitleFromFilename(safeFilename),
    contentHtml: sanitizeDocumentHtml(rawHtml),
    sourceFilename: safeFilename,
  };
}
