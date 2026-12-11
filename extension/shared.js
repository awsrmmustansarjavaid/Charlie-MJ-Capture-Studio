export const DEFAULTS = { captureCaption: "", filenamePrefix: "Charlie-MJ-Captures", filenameTemplate: "{type}-{date}", imageFormat: "png", imageQuality: 90, scrollDelay: 0, recordingQuality: "high", frameRate: "30", recordingFormat: "webm", tabAudio: true, microphone: false };
const safe = (s) => String(s).replace(/[\\/:*?"<>|]/g, "-").replace(/^\.+/, "") || "capture";
export const fileName = (s, type, ext, now = new Date()) =>
  `${safe(s.filenamePrefix)}/${safe(s.filenameTemplate.replaceAll("{type}", type).replaceAll("{date}", now.toISOString().replace(/[:.]/g, "-")))}.${ext}`;

/** Build a PDF with one page per JPEG. */
export function makePdf(images) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let length = 0;
  const push = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); length += b.length; };
  const obj = (n, body, stream) => {
    offsets[n] = length; push(`${n} 0 obj\n${body}\n`);
    if (stream) { push("stream\n"); push(stream); push("\nendstream\n"); }
    push("endobj\n");
  };
  push("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, `<</Type/Pages/Count ${images.length}/Kids[${images.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  images.forEach(({ jpeg, width, height }, i) => {
    const n = 3 + i * 3, k = Math.min(1, 14400 / Math.max(width, height)), W = width * k, H = height * k;
    const draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${draw.length}>>`, draw);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>`, jpeg);
  });
  const xref = length, size = 3 + images.length * 3;
  push(`xref\n0 ${size}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${size}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
