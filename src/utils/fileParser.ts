/**
 * Client-side file text/image extraction utilities.
 * Text:  .txt, .md  → plain FileReader
 * Text:  .pdf       → pdfjs-dist
 * Text:  .doc/.docx → mammoth
 * Image: .jpg, .jpeg, .png, .gif, .webp, .bmp → base64 encode for Gemini Vision
 */

// ── Types ────────────────────────────────────────────────────────────────────

export interface ImagePayload {
  type: "image";
  base64: string;
  mimeType: string;
  fileName: string;
  previewUrl: string; // object URL for in-modal preview
}

export type ExtractResult = string | ImagePayload;

// ── Image MIME map ────────────────────────────────────────────────────────────
const IMAGE_EXTS: Record<string, string> = {
  jpg:  "image/jpeg",
  jpeg: "image/jpeg",
  png:  "image/png",
  gif:  "image/gif",
  webp: "image/webp",
  bmp:  "image/bmp",
};

export const IMAGE_EXTENSIONS = Object.keys(IMAGE_EXTS).map((e) => `.${e}`);
export const TEXT_EXTENSIONS   = [".pdf", ".docx", ".doc", ".txt", ".md"];
export const ALL_EXTENSIONS    = [...TEXT_EXTENSIONS, ...IMAGE_EXTENSIONS];

// ── Main dispatcher ───────────────────────────────────────────────────────────

export async function extractFromFile(file: File): Promise<ExtractResult> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (ext === "txt" || ext === "md")               return extractFromTxt(file);
  if (ext === "pdf")                               return extractFromPdf(file);
  if (ext === "docx" || ext === "doc")             return extractFromDocx(file);
  if (IMAGE_EXTS[ext])                             return extractFromImage(file, IMAGE_EXTS[ext]);

  throw new Error(
    `Unsupported file type: .${ext}. Supported: PDF, DOCX, TXT, MD, JPG, PNG, GIF, WEBP, BMP.`
  );
}

/** Kept for backward-compat — works only for text files */
export async function extractTextFromFile(file: File): Promise<string> {
  const result = await extractFromFile(file);
  if (typeof result === "string") return result;
  throw new Error("extractTextFromFile called on an image. Use extractFromFile instead.");
}

// ── Plain Text ────────────────────────────────────────────────────────────────
function extractFromTxt(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = (e) => resolve((e.target?.result as string) || "");
    reader.onerror = () => reject(new Error("Failed to read text file."));
    reader.readAsText(file, "utf-8");
  });
}

// ── PDF via pdfjs-dist ────────────────────────────────────────────────────────
async function extractFromPdf(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page    = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text    = content.items
      .map((item: any) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(text);
  }

  const fullText = pages.join("\n\n").trim();
  if (!fullText)
    throw new Error(
      "This PDF appears to be image-based (scanned). Try uploading a photo of the page instead."
    );
  return fullText;
}

// ── DOCX via mammoth ──────────────────────────────────────────────────────────
async function extractFromDocx(file: File): Promise<string> {
  const mammoth   = await import("mammoth");
  const arrayBuffer = await file.arrayBuffer();
  const result    = await mammoth.extractRawText({ arrayBuffer });
  const text      = result.value.trim();
  if (!text) throw new Error("Could not extract text from the Word document.");
  return text;
}

// ── Image → base64 for Gemini Vision ─────────────────────────────────────────
function extractFromImage(file: File, mimeType: string): Promise<ImagePayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return reject(new Error("Could not read image file."));
      // Strip the "data:image/xxx;base64," prefix to get raw base64
      const base64 = dataUrl.split(",")[1];
      resolve({
        type: "image",
        base64,
        mimeType,
        fileName: file.name,
        previewUrl: dataUrl,       // full data-URL usable in <img src>
      });
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}
