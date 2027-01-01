// Hands a finished file to the browser. Files are made on this device and never pass through the server.
const TYPES: Record<string, string> = { docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
export function download(name: string, data: BlobPart | Blob, type = TYPES[name.split(".").pop()!] ?? "application/octet-stream") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name.replace(/\s*[–—·]\s*/g, " - ").replace(/[\\/:*?"<>|]/g, " "); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
