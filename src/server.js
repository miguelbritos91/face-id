import express from 'express';
import morgan from 'morgan';
import helmet from 'helmet';
import cors from 'cors';
import 'dotenv/config';

import routes from './routes.js';
import { loadModels } from './faceService.js';

const app = express();
const PORT = process.env.PORT || 8080;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

app.get('/', (req, res) => res.json({ ok: true, name: 'face-api-server', version: '1.0.0' }));
app.use('/api', routes);

// Inicio del servidor tras cargar modelos
(async () => {
  console.log('Loading models...');
  await loadModels();
  console.log('Models loaded. Starting server on port', PORT);
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
})().catch(err => {
  console.error('Fatal on startup:', err);
  process.exit(1);
});
