import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  AI_ASSIST_ACTIONS,
  runNoteAiAssist,
  type AiAssistAction,
} from './src/lib/geminiServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// ============================================================================
// AI Notes Assistant Route (Server-Side Gemini SDK)
// ============================================================================

app.post('/api/ai/assist', async (req, res) => {
  try {
    const { action, title, content, customPrompt } = req.body ?? {};
    if (!AI_ASSIST_ACTIONS.includes(action as AiAssistAction)) {
      res.status(400).json({ error: 'Unsupported AI assistant action.' });
      return;
    }
    const trimmedContent = String(content ?? '').trim();
    const trimmedTitle = String(title ?? '').trim();
    if (!trimmedContent && !trimmedTitle) {
      res.status(400).json({
        error: 'Add some text to your note before asking the AI assistant.',
      });
      return;
    }

    const result = await runNoteAiAssist({
      action: action as AiAssistAction,
      title: trimmedTitle.slice(0, 300),
      content: trimmedContent.slice(0, 30000),
      customPrompt: typeof customPrompt === 'string' ? customPrompt.slice(0, 500) : undefined,
    });

    res.json({ result });
  } catch (error: unknown) {
    console.error('POST /api/ai/assist error:', error);
    const rawMsg = error instanceof Error ? error.message : String(error);
    if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED')) {
      res.status(502).json({
        error: 'AI service key is invalid or unauthorized. Please check Settings > Secrets.',
      });
      return;
    }
    if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      res.status(429).json({
        error: 'AI assistant rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')) {
      res.status(503).json({
        error: 'AI service is temporarily busy. Please try again in a moment.',
      });
      return;
    }
    res.status(502).json({
      error: 'AI assistant is temporarily unavailable. Please try again later.',
    });
  }
});

// ============================================================================
// Vite Dev Middleware & Production Static Assets
// ============================================================================

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
