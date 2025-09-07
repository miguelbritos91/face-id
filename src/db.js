import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import 'dotenv/config';

const DB_PATH = process.env.SQLITE_PATH || './data/faceapi.sqlite';
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

export function insertFace(faceId, userId, descriptor) {
  const stmt = db.prepare('INSERT INTO faces (face_id, user_id, descriptor, created_at) VALUES (?, ?, ?, ?)');
  const now = new Date().toISOString();
  stmt.run(faceId, userId, Buffer.from(new Float32Array(descriptor).buffer), now);
}

export function getDescriptorsByUser(userId) {
  const stmt = db.prepare('SELECT face_id, descriptor FROM faces WHERE user_id = ?');
  const rows = stmt.all(userId);
  return rows.map(r => ({
    faceId: r.face_id,
    descriptor: new Float32Array(r.descriptor.buffer, r.descriptor.byteOffset, r.descriptor.byteLength / 4)
  }));
}
