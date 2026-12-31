import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const DECK_ID_RE = /^[a-zA-Z0-9_-]{1,40}$/;
const FILENAME_RE = /^[a-zA-Z0-9_-]{1,80}\.(jpg|jpeg|png|webp)$/i;
const IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp)$/i;
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB for photo uploads

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          resolve(parsed as Record<string, unknown>);
        } else {
          reject(new Error('Invalid JSON object'));
        }
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function ensureContained(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir) + path.sep;
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase);
}

/**
 * Dev-only Vite plugin providing local disk persistence for the GUI Presentation Studio.
 * Uses `configureServer`, so it never runs in production builds or static hosting.
 */
export function editorDevPlugin(): Plugin {
  return {
    name: 'year-in-review-local-editor',
    apply: 'serve',
    configureServer(server) {
      const rootDir = server.config.root;
      const personalDataDir = path.resolve(rootDir, 'src/data/personal');
      const personalAssetsDir = path.resolve(rootDir, 'public/assets/personal');

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/__editor/')) {
          next();
          return;
        }

        const url = new URL(req.url, 'http://localhost');

        // 1. Status probe
        if (req.method === 'GET' && url.pathname === '/__editor/status') {
          sendJson(res, 200, { ok: true, mode: 'local-dev' });
          return;
        }

        // 2. List uploaded photos for a deck
        if (req.method === 'GET' && url.pathname === '/__editor/photos') {
          const deckId = url.searchParams.get('deckId') ?? '';
          if (!DECK_ID_RE.test(deckId)) {
            sendJson(res, 400, { ok: false, error: 'Invalid deckId' });
            return;
          }
          const deckAssetsDir = path.join(personalAssetsDir, deckId);
          if (!ensureContained(personalAssetsDir, deckAssetsDir)) {
            sendJson(res, 400, { ok: false, error: 'Invalid path' });
            return;
          }
          try {
            if (!fs.existsSync(deckAssetsDir)) {
              sendJson(res, 200, { ok: true, photos: [] });
              return;
            }
            const files = fs
              .readdirSync(deckAssetsDir)
              .filter((f) => IMAGE_EXT_RE.test(f))
              .sort()
              .map((filename) => ({
                filename,
                src: `/assets/personal/${deckId}/${filename}`,
              }));
            sendJson(res, 200, { ok: true, photos: files });
          } catch (err) {
            sendJson(res, 500, {
              ok: false,
              error: err instanceof Error ? err.message : 'Failed to list photos',
            });
          }
          return;
        }

        // 3. Save deck TypeScript config to src/data/personal/<deckId>.ts
        if (req.method === 'POST' && url.pathname === '/__editor/save-deck') {
          try {
            const body = await readJsonBody(req);
            const deckId = typeof body.deckId === 'string' ? body.deckId.trim() : '';
            const source = typeof body.source === 'string' ? body.source : '';

            if (!DECK_ID_RE.test(deckId) || deckId.toLowerCase() === 'example') {
              sendJson(res, 400, {
                ok: false,
                error: 'Invalid deckId (cannot overwrite example template)',
              });
              return;
            }
            if (!source.trim()) {
              sendJson(res, 400, { ok: false, error: 'Empty config source' });
              return;
            }

            fs.mkdirSync(personalDataDir, { recursive: true });
            const targetFile = path.join(personalDataDir, `${deckId}.ts`);
            if (!ensureContained(personalDataDir, targetFile)) {
              sendJson(res, 400, { ok: false, error: 'Invalid target path' });
              return;
            }

            const tmpFile = `${targetFile}.tmp-${Date.now()}`;
            fs.writeFileSync(tmpFile, source, 'utf-8');
            fs.renameSync(tmpFile, targetFile);

            sendJson(res, 200, {
              ok: true,
              path: `src/data/personal/${deckId}.ts`,
            });
          } catch (err) {
            sendJson(res, 500, {
              ok: false,
              error: err instanceof Error ? err.message : 'Failed to save deck',
            });
          }
          return;
        }

        // 4. Upload optimized photo to public/assets/personal/<deckId>/<filename>
        if (req.method === 'POST' && url.pathname === '/__editor/upload-photo') {
          try {
            const body = await readJsonBody(req);
            const deckId = typeof body.deckId === 'string' ? body.deckId.trim() : '';
            const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
            const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';

            if (!DECK_ID_RE.test(deckId) || deckId.toLowerCase() === 'example') {
              sendJson(res, 400, { ok: false, error: 'Invalid deckId' });
              return;
            }
            if (!FILENAME_RE.test(filename)) {
              sendJson(res, 400, {
                ok: false,
                error: 'Invalid filename (use letters, numbers, -, _ with jpg/png/webp)',
              });
              return;
            }
            if (!dataBase64) {
              sendJson(res, 400, { ok: false, error: 'Missing image data' });
              return;
            }

            const stripped = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
            const buffer = Buffer.from(stripped, 'base64');
            if (buffer.length === 0) {
              sendJson(res, 400, { ok: false, error: 'Decoded image is empty' });
              return;
            }

            const deckAssetsDir = path.join(personalAssetsDir, deckId);
            const targetFile = path.join(deckAssetsDir, filename);
            if (
              !ensureContained(personalAssetsDir, deckAssetsDir) ||
              !ensureContained(deckAssetsDir, targetFile)
            ) {
              sendJson(res, 400, { ok: false, error: 'Invalid target path' });
              return;
            }

            fs.mkdirSync(deckAssetsDir, { recursive: true });
            fs.writeFileSync(targetFile, buffer);

            sendJson(res, 200, {
              ok: true,
              filename,
              src: `/assets/personal/${deckId}/${filename}`,
            });
          } catch (err) {
            sendJson(res, 500, {
              ok: false,
              error: err instanceof Error ? err.message : 'Failed to upload photo',
            });
          }
          return;
        }

        sendJson(res, 404, { ok: false, error: 'Unknown editor endpoint' });
      });
    },
  };
}
