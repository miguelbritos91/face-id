import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODELS_DIR = process.env.MODELS_DIR || path.join(__dirname, '..', 'models');

// Models list from @vladmandic/face-api repository release (ssd_mobilenetv1, face_landmark_68, face_recognition).
const FILES = [
  // ssd_mobilenetv1
  'ssd_mobilenetv1_model-weights_manifest.json',
  'ssd_mobilenetv1_model-shard1',
  // face landmark 68
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1',
  // face recognition
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1',
];

// CDN hosting (mirrors). You may switch to your own hosting if needed.
const BASE = 'https://vladmandic.github.io/face-api/model/';

async function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, res => {
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', err => reject(err));
  });
}

(async () => {
  if (!fs.existsSync(MODELS_DIR)) fs.mkdirSync(MODELS_DIR, { recursive: true });

  for (const f of FILES) {
    const url = BASE + f;
    const dest = path.join(MODELS_DIR, f);
    if (fs.existsSync(dest)) {
      console.log('exists', f);
      continue;
    }
    console.log('downloading', f);
    await download(url, dest);
  }
  console.log('Models ready at', MODELS_DIR);
})().catch(err => {
  console.error('Download failed:', err);
  process.exit(1);
});
