import { Storage } from '@google-cloud/storage';
import path from 'path';
import { fileURLToPath } from 'url'; // Needed for __filename and __dirname in ES modules
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createStorageClient() {
  if (process.env.GOOGLE_CLOUD_CREDENTIALS_JSON) {
    return new Storage({
      credentials: JSON.parse(process.env.GOOGLE_CLOUD_CREDENTIALS_JSON)
    });
  }

  const localCredentialsPath = path.join(__dirname, '..', 'google-credentials.json');
  if (fs.existsSync(localCredentialsPath)) {
    return new Storage({ keyFilename: localCredentialsPath });
  }

  return new Storage();
}

const storage = createStorageClient();
const bucketName = process.env.GOOGLE_CLOUD_STORAGE_BUCKET || 'insurance-llm-bucket';
const bucket = storage.bucket(bucketName);

export const uploadImage = (file) => new Promise((resolve, reject) => {
  if (!file) {
    reject(new Error('No image file provided.'));
    return;
  }

  // Create a unique filename
  const gcsFileName = `${Date.now()}-${file.originalname}`;
  const blob = bucket.file(gcsFileName);

  const blobStream = blob.createWriteStream({
    resumable: false,
    gzip: true
  });

  blobStream.on('error', (err) => {
    reject(err);
  });

  blobStream.on('finish', () => {
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${blob.name}`;
    resolve(publicUrl);
  });

  blobStream.end(file.buffer);
});
