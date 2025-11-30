import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const QR_FOLDER = path.join(__dirname, '../../uploads/vendor-qr');

function ensureQrFolder() {
  if (!fs.existsSync(QR_FOLDER)) {
    fs.mkdirSync(QR_FOLDER, { recursive: true });
  }
}

/**
 * Generate a QR code PNG with the provided content and return its paths.
 * @param {string} content - The payload encoded in the QR code.
 * @param {string} filenameBase - Base filename (without extension).
 * @returns {Promise<{ filePath: string, relativePath: string }>}
 */
export async function generateQrCodeImage(content, filenameBase) {
  ensureQrFolder();
  const safeName = filenameBase.replace(/[^a-zA-Z0-9_-]/g, '');
  const finalName = safeName || `qr-${Date.now()}`;
  const filePath = path.join(QR_FOLDER, `${finalName}.png`);
  await QRCode.toFile(filePath, content, {
    type: 'png',
    margin: 1,
    width: 400,
    errorCorrectionLevel: 'M'
  });
  return {
    filePath,
    relativePath: `/uploads/vendor-qr/${finalName}.png`
  };
}

export function getQrFolderAbsolutePath() {
  ensureQrFolder();
  return QR_FOLDER;
}
