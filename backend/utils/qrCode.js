const path = require('path');
const fs = require('fs/promises');
const QRCode = require('qrcode');

const QR_DIR = path.join(__dirname, '..', 'qrcodes');

const ensureQrDir = async () => {
  await fs.mkdir(QR_DIR, { recursive: true });
};

const sanitizeForFileName = (value) => {
  return String(value)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
};

const generateQrCodeFile = async (value, filePrefix) => {
  await ensureQrDir();
  const safeValue = sanitizeForFileName(value);
  const safePrefix = sanitizeForFileName(filePrefix);
  const fileName = `${safePrefix}_${safeValue}_${Date.now()}.png`;
  const filePath = path.join(QR_DIR, fileName);

  await QRCode.toFile(filePath, value, { width: 300, margin: 1 });

  return fileName;
};

module.exports = {
  generateQrCodeFile
};
