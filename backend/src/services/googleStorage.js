import { Storage } from '@google-cloud/storage';
import path from 'path';
import { fileURLToPath } from 'url'; // Needed for __filename and __dirname in ES modules

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize storage client with explicit keyFilename
const storage = new Storage({
  keyFilename: path.join(__dirname, '..', 'google-credentials.json') // Path to your service account key file
});

const bucketName = 'insurance-llm-bucket'; // <-- IMPORTANT: Replace with your bucket name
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
