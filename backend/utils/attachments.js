const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB per file

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Accepts { name, type, dataBase64 } (dataBase64 may be a raw base64 string
// or a data URL like "data:application/pdf;base64,....").
// Returns the attachment sub-document fields, or throws on invalid input.
function saveBase64Attachment(file, uploader) {
  const { name, type } = file;
  let raw = file.dataBase64 || "";

  if (!name || !raw) {
    throw new Error("Each attachment needs a file name and file data.");
  }

  const commaIdx = raw.indexOf("base64,");
  if (commaIdx !== -1) raw = raw.slice(commaIdx + "base64,".length);

  const buffer = Buffer.from(raw, "base64");
  if (buffer.length === 0) {
    throw new Error(`Couldn't read the file "${name}".`);
  }
  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error(`"${name}" is larger than the 10MB attachment limit.`);
  }

  const ext = path.extname(name);
  const diskName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, diskName), buffer);

  return {
    originalName: name,
    fileName: diskName,
    mimeType: type || "application/octet-stream",
    size: buffer.length,
    url: `/uploads/${diskName}`,
    uploadedBy: uploader._id,
    uploadedByEmail: uploader.email,
    uploadedAt: new Date(),
  };
}

function deleteAttachmentFile(fileName) {
  const filePath = path.join(UPLOAD_DIR, fileName);
  fs.unlink(filePath, () => {}); // best-effort, ignore errors
}

module.exports = { saveBase64Attachment, deleteAttachmentFile, UPLOAD_DIR, MAX_FILE_BYTES };
