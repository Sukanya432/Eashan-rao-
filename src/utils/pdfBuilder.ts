import { jsPDF } from "jspdf";
import { PdfBuilderPage } from "../types";

function loadImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number; format: "JPEG" | "PNG" }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const format = dataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
      resolve({ width: img.naturalWidth || 1200, height: img.naturalHeight || 900, format });
    };
    img.onerror = () => reject(new Error("Could not load image page for PDF export."));
    img.src = dataUrl;
  });
}

export async function buildPdfFromPages(
  pages: PdfBuilderPage[],
  documentTitle: string
): Promise<{
  base64Data: string;
  dataUrl: string;
  blob: Blob;
  fileName: string;
}> {
  if (pages.length === 0) {
    throw new Error("Add at least one photo or note page before creating a PDF.");
  }

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "letter",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const maxContentWidth = pageWidth - margin * 2;
  const maxContentHeight = pageHeight - margin * 2 - 24;

  for (let i = 0; i < pages.length; i++) {
    if (i > 0) {
      doc.addPage("letter", "portrait");
    }

    const page = pages[i];

    // Subtle page header
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    const safeTitle = (documentTitle.trim() || "Study Worksheet").slice(0, 60);
    doc.text(`${safeTitle} — Page ${i + 1} of ${pages.length}`, margin, margin - 10);

    if (page.kind === "image" && page.imageDataUrl) {
      const dims = await loadImageDimensions(page.imageDataUrl);
      const scale = Math.min(
        maxContentWidth / dims.width,
        maxContentHeight / dims.height
      );
      const drawWidth = dims.width * scale;
      const drawHeight = dims.height * scale;
      const x = margin + (maxContentWidth - drawWidth) / 2;
      const y = margin + 8;

      doc.addImage(page.imageDataUrl, dims.format, x, y, drawWidth, drawHeight);
    } else if (page.kind === "text") {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.setTextColor(15, 23, 42);
      const heading = page.textHeading?.trim() || "Worksheet Question";
      const headingLines = doc.splitTextToSize(heading, maxContentWidth);
      doc.text(headingLines, margin, margin + 22);

      const startY = margin + 22 + headingLines.length * 20 + 10;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      const bodyText = page.textBody?.trim() || "";
      const bodyLines = doc.splitTextToSize(bodyText, maxContentWidth);
      doc.text(bodyLines, margin, startY);
    }
  }

  const safeSlug = (documentTitle.trim() || "study-packet")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `${safeSlug || "study-packet"}.pdf`;

  const blob = doc.output("blob");
  const dataUriString = doc.output("datauristring");
  const base64Data = dataUriString.split(",")[1] || "";

  return {
    base64Data,
    dataUrl: `data:application/pdf;base64,${base64Data}`,
    blob,
    fileName,
  };
}

export async function fileToBase64(file: File): Promise<{
  base64Data: string;
  dataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64Data = dataUrl.split(",")[1] || "";
      resolve({ base64Data, dataUrl });
    };
    reader.onerror = () => reject(new Error("Unable to read the selected file."));
    reader.readAsDataURL(file);
  });
}

export async function imageUrlToBase64(url: string): Promise<{
  base64Data: string;
  dataUrl: string;
  mimeType: string;
}> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load sample worksheet.");
  }
  const blob = await response.blob();
  const mimeType = blob.type || "image/jpeg";
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64Data = dataUrl.split(",")[1] || "";
      resolve({ base64Data, dataUrl, mimeType });
    };
    reader.onerror = () => reject(new Error("Could not encode sample worksheet."));
    reader.readAsDataURL(blob);
  });
}
