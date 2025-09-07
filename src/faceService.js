import * as faceapi from '@vladmandic/face-api';
import { Canvas, Image, ImageData, loadImage, createCanvas } from 'canvas';
import fs from 'fs';
import path from 'path';
import 'dotenv/config';

// Monkey-patch for face-api to use node-canvas
faceapi.env.monkeyPatch({ Canvas, Image, ImageData });

const MODELS_DIR = process.env.MODELS_DIR || './models';

let modelsLoaded = false;

export async function loadModels() {
  if (modelsLoaded) return;
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(MODELS_DIR);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(MODELS_DIR);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(MODELS_DIR);
  modelsLoaded = true;
}

export async function imageToTensor(input) {
  // input can be Buffer (binary), or path
  if (Buffer.isBuffer(input)) {
    const img = await loadImage(input);
    return img;
  } else if (typeof input === 'string') {
    const img = await loadImage(input);
    return img;
  } else {
    throw new Error('Unsupported image input');
  }
}

export async function getDescriptorFromBuffer(buf) {
  await loadModels();
  const img = await imageToTensor(buf);
  const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
  if (!detection) return null;
  return detection.descriptor; // Float32Array[128]
}

export function distanceEuclidean(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function decodeBase64Image(dataString) {
  // Accept dataURL or pure base64
  let base64 = dataString;
  const dataUrlPrefix = /^data:image\/(png|jpeg|jpg);base64,/i;
  base64 = base64.replace(dataUrlPrefix, '');
  base64 = base64.replace(/\s/g, '+');
  return Buffer.from(base64, 'base64');
}
