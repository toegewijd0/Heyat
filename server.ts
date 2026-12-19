import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(ai) });
  });

  app.post('/api/analyze-edl', async (req, res) => {
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in environment secrets.',
      });
      return;
    }

    const { directive, topics, currentMap } = req.body ?? {};
    if (!directive || typeof directive !== 'string' || !Array.isArray(topics)) {
      res.status(400).json({ error: 'Provide a creative directive and topic list.' });
      return;
    }

    try {
      const prompt = [
        'You are a Lead Automated Post-Production Director.',
        'Available Style Blueprints:',
        '- style_1: editorial_split_screen_duotone_commentary (analytical, Quranic/evidence breakdown)',
        '- style_2: triptych_monologue_cinematic_reel (dramatic cold open, tri-band split, white bloom)',
        '- style_3: beat_synced_reel_cut (rapid 1.1s downbeat cuts, chromatic aberration)',
        '- style_4: kinetic_tech_essay_v1 (1.8s kinetic callouts, exponential punch-in)',
        '- style_5: editorial_documentary_flow (3.6s measured dolly push, chapter cards)',
        '- style_6: persian_heritage_storyteller_hybrid (warm vignette, climax letterbox push-in, ambient pad)',
        '',
        `Current Topic-to-Style Map: ${JSON.stringify(currentMap)}`,
        `Topics: ${JSON.stringify(topics.map((t: any) => ({ topic_id: t.topic_id, label: t.topic_label, tone: t.emotional_tone, hook: t.hook_strength_1_to_10 })))}`,
        `Director Creative Brief: ${directive}`,
        '',
        'Return JSON with "style_map" (object mapping each topic_id to one of style_1..style_6) and "director_rationale" (2 concise sentences explaining the pacing and visual blend).',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              style_map: {
                type: 'object',
                properties: {
                  TOPIC_01: { type: 'string' },
                  TOPIC_02: { type: 'string' },
                  TOPIC_03: { type: 'string' },
                  TOPIC_04: { type: 'string' },
                  TOPIC_05: { type: 'string' },
                  TOPIC_06: { type: 'string' },
                },
                required: ['TOPIC_01', 'TOPIC_02', 'TOPIC_03', 'TOPIC_04', 'TOPIC_05', 'TOPIC_06'],
              },
              director_rationale: { type: 'string' },
            },
            required: ['style_map', 'director_rationale'],
          },
        },
        store: false,
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      res.json(parsed);
    } catch (err: any) {
      const status = err?.statusCode || err?.status || 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: err?.message || 'Unable to generate AI style recommendation right now.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
