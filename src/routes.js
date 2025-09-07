import express from 'express';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { insertFace, getDescriptorsByUser } from './db.js';
import { getDescriptorFromBuffer, distanceEuclidean, decodeBase64Image } from './faceService.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB

const router = express.Router();

/**
 * POST /api/rekognition/face/register
 * Fields:
 *  - userId: string (required)
 *  - photo: multipart file OR imageBase64: string
 */
router.post('/rekognition/face/register', upload.single('photo'), async (req, res) => {
  try {
    const userId = req.body.userId;
    if (!userId) return res.status(400).json({ ok: false, msg: 'userId is required' });

    let buffer = null;
    if (req.file && req.file.buffer) buffer = req.file.buffer;
    else if (req.body.imageBase64) buffer = decodeBase64Image(req.body.imageBase64);
    else return res.status(400).json({ ok: false, msg: 'Image is required (photo or imageBase64)' });

    const descriptor = await getDescriptorFromBuffer(buffer);
    if (!descriptor) return res.status(200).json({ ok: false, msg: 'No face detected' });

    const faceId = 'f_' + nanoid(16);
    insertFace(faceId, userId, descriptor);

    return res.json({
      ok: true,
      msg: 'Face registered',
      faceId,
      userId,
      distance: null,
      descriptorLength: descriptor.length
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, msg: 'Server error', error: String(err.message || err) });
  }
});

/**
 * POST /api/rekognition/face/compare
 * Fields:
 *  - externalUserId: string (required)
 *  - photo: multipart file OR imageBase64: string
 *  - threshold: float (optional, default from env FACE_MATCH_THRESHOLD)
 */
router.post('/rekognition/face/compare', upload.single('photo'), async (req, res) => {
  try {
    const userId = req.body.externalUserId;
    if (!userId) return res.status(400).json({ ok: false, msg: 'externalUserId is required' });

    const threshold = req.body.threshold ? parseFloat(req.body.threshold) : parseFloat(process.env.FACE_MATCH_THRESHOLD || '0.6');

    let buffer = null;
    if (req.file && req.file.buffer) buffer = req.file.buffer;
    else if (req.body.imageBase64) buffer = decodeBase64Image(req.body.imageBase64);
    else return res.status(400).json({ ok: false, msg: 'Image is required (photo or imageBase64)' });

    const probe = await getDescriptorFromBuffer(buffer);
    if (!probe) return res.status(200).json({ ok: false, msg: 'No face detected', matched: false });

    const rows = getDescriptorsByUser(userId);
    if (rows.length === 0) {
      return res.status(200).json({ ok: true, msg: 'No enrollment for user', matched: false, distance: null, threshold });
    }

    // Find best match (minimum distance)
    let best = { faceId: null, distance: Number.POSITIVE_INFINITY };
    for (const row of rows) {
      const d = distanceEuclidean(probe, row.descriptor);
      if (d < best.distance) best = { faceId: row.faceId, distance: d };
    }

    const matched = best.distance <= threshold;
    return res.json({
      ok: true,
      msg: matched ? 'Match' : 'No match',
      matched,
      distance: best.distance,
      threshold,
      faceId: best.faceId,
      userId
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, msg: 'Server error', error: String(err.message || err) });
  }
});

export default router;
