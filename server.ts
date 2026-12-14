import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { VideoProject } from './src/types/studio';
import {
  buildHermesMcpConfigYaml,
  buildHermesSkillMarkdown,
  HERMES_APP_VERSION,
  HERMES_MCP_SERVER_KEY,
  HERMES_SKILL_NAME,
} from './src/engine/hermesPackage';
import {
  createInMemoryMcpState,
  handleMcpJsonRpc,
  MCP_PROMPTS,
  MCP_RESOURCES,
  MCP_TOOLS,
  type JsonRpcRequest,
} from './src/server/mcpHandler';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

const mcpState = createInMemoryMcpState(`http://localhost:${PORT}`);

function resolveRequestOrigin(req: express.Request): string {
  const host = req.get('host');
  if (!host) return `http://localhost:${PORT}`;
  const protoHeader = req.get('x-forwarded-proto');
  const proto = protoHeader ? protoHeader.split(',')[0].trim() : req.protocol || 'http';
  return `${proto}://${host}`;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}



app.post('/api/ai/generate-prompts', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets to generate AI prompts.',
      });
    }

    const body = req.body as {
      projectTitle?: string;
      projectConcept?: string;
      aspectRatio?: string;
      estimatedDurationSec?: number;
      preferredVisualStyle?: string;
      videoPlatform?: string;
      imagePlatform?: string;
      extraDirection?: string;
      panels?: Array<Record<string, unknown>>;
      nodes?: Array<Record<string, unknown>>;
      edges?: Array<Record<string, unknown>>;
      images?: Array<{
        nodeLabel?: string;
        category?: string;
        mimeType?: string;
        base64Data?: string;
      }>;
    };

    const nodes = Array.isArray(body?.nodes) ? body.nodes : [];
    const panels = Array.isArray(body?.panels) ? body.panels : [];
    const title = typeof body?.projectTitle === 'string' ? body.projectTitle.trim() : '';
    const concept = typeof body?.projectConcept === 'string' ? body.projectConcept.trim() : '';
    if (!title && !concept && nodes.length === 0 && panels.length === 0) {
      return res.status(400).json({
        error: 'Add at least one concept node, panel, or brief before generating prompts.',
      });
    }

    const systemInstruction = [
      'You are an expert AI video pre-production prompt engineer.',
      'Given a user’s video concept nodes (Idea, Character, Environment, Visual Style, Scenes, Shots, Notes, etc.), optional sequential storyboard panels (ordered from Panel 01 to Panel N, beginning to end), and any attached visual reference images, synthesize a cohesive, production-ready set of universal prompts.',
      panels.length > 0
        ? 'IMPORTANT: The user organized their concept into sequential panels from beginning to end. Structure the generated storyboard/video prompts in exact chronological order matching Panel 01 through Panel N, referencing each panel title in sceneRef.'
        : '',
      `Write universal, platform-agnostic Image Prompts (for characters, environments, and storyboard keyframes) that work in any AI image generator. State composition, subject, wardrobe, lighting, texture, mood, and aspect ratio (${body.aspectRatio || '16:9'}) in clean natural language.`,
      'Write universal, platform-agnostic Video Prompts that work in any AI video generator. Clearly describe subject, framing, camera angle & movement, lighting, atmosphere, and chronological action over 4–6 second clips in clean natural language.',
      'IMPORTANT: Do NOT use platform-specific CLI flags or syntax (no --ar, --v, --style raw, --cref, --sref, --no) and do NOT mention specific brand names like Midjourney, Runway, Kling, Sora, Veo, Flux, or Higgsfield inside the prompts.',
      'If visual reference images are provided, analyze their composition, wardrobe, colors, and lighting and reflect those concrete visual details in the generated prompts.',
      'Generate 4 to 7 distinct, high-impact prompts covering: Character/World Image Prompts, Keyframe Image Prompts, and Shot-by-Shot Video Prompts.',
      'Return valid JSON matching the exact response schema.',
    ]
      .filter(Boolean)
      .join('\n');

    const conceptContext = {
      projectTitle: title || 'Untitled Video Concept',
      projectConcept: concept,
      aspectRatio: body.aspectRatio || '16:9',
      estimatedDurationSec: body.estimatedDurationSec || 30,
      preferredVisualStyle: body.preferredVisualStyle || 'Cinematic',
      promptMode: 'Universal General Image & Video Prompts (platform-agnostic)',
      extraDirection: body.extraDirection || '',
      panels,
      nodes,
      edges: Array.isArray(body?.edges) ? body.edges : [],
    };

    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    const attachedImages = Array.isArray(body?.images) ? body.images.slice(0, 4) : [];
    for (const img of attachedImages) {
      if (img?.mimeType && img?.base64Data) {
        parts.push({
          text: `Visual reference uploaded on node "${img.nodeLabel || 'Node'}" (${img.category || 'reference'}):`,
        });
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.base64Data,
          },
        });
      }
    }

    parts.push({
      text: `Create a universal set of general Image and Video production prompts based on this complete video concept:\n${JSON.stringify(
        conceptContext,
        null,
        2
      )}`,
    });

    const generateConfig = {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          conceptSummary: {
            type: Type.STRING,
            description: 'A crisp 1-2 sentence synthesis of the video concept and visual direction.',
          },
          prompts: {
            type: Type.ARRAY,
            description: '4 to 7 ready-to-paste universal AI image and video prompts.',
            items: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Clear short title (e.g. "Character Sheet: Mara" or "Shot 1 — Opening Reveal").',
                },
                category: {
                  type: Type.STRING,
                  enum: [
                    'Character',
                    'Environment',
                    'Visual Style',
                    'Storyboard',
                    'Image Generation',
                    'Video Generation',
                    'Camera Movement',
                    'Motion',
                    'Audio',
                  ],
                },
                platform: {
                  type: Type.STRING,
                  enum: ['Image Prompt', 'Video Prompt', 'Audio', 'General'],
                  description: 'General prompt type ("Image Prompt", "Video Prompt", "Audio", or "General"). Never a specific brand name.',
                },
                sceneRef: {
                  type: Type.STRING,
                  description: 'Which scene, shot, panel, or concept part this prompt serves.',
                },
                promptText: {
                  type: Type.STRING,
                  description: 'Complete copy-ready universal natural-language prompt text without platform flags.',
                },
                negativeText: {
                  type: Type.STRING,
                  description: 'Optional things to avoid (plain words, no --no prefix).',
                },
                referenceNotes: {
                  type: Type.STRING,
                  description: 'Optional continuity or reference-image tip.',
                },
              },
              required: ['title', 'category', 'platform', 'sceneRef', 'promptText'],
            },
          },
        },
        required: ['conceptSummary', 'prompts'],
      },
    };

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: generateConfig,
      });
    } catch (primaryErr: unknown) {
      const primaryMsg = primaryErr instanceof Error ? primaryErr.message : '';
      if (/503|UNAVAILABLE|high demand|overloaded/i.test(primaryMsg)) {
        response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: { parts },
          config: generateConfig,
        });
      } else {
        throw primaryErr;
      }
    }

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    return res.json({
      conceptSummary: parsed.conceptSummary || 'Generated prompts from your video concept.',
      prompts: Array.isArray(parsed.prompts) ? parsed.prompts : [],
    });
  } catch (err: unknown) {
    let message =
      err instanceof Error ? err.message : 'Unexpected server error generating concept prompts.';
    try {
      const maybeJson = JSON.parse(message);
      if (maybeJson?.error?.message) {
        message = maybeJson.error.message;
      }
    } catch {
      // Keep original message if not JSON
    }
    console.error('[AI Generate Prompts Error]', message);
    return res.status(500).json({ error: message });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Sync active studio concept from browser to server so Hermes Agent MCP reads live edits
app.post('/api/hermes/sync', (req, res) => {
  const body = req.body as { project?: VideoProject };
  const project = body?.project;
  if (
    !project ||
    typeof project !== 'object' ||
    typeof project.title !== 'string' ||
    !Array.isArray(project.nodes) ||
    !Array.isArray(project.edges)
  ) {
    return res.status(400).json({ error: 'Invalid project payload for Hermes sync.' });
  }
  mcpState.setSyncedProject(project);
  return res.json({
    ok: true,
    syncedAt: mcpState.getSyncedAt(),
    title: project.title,
    nodeCount: project.nodes.length,
    panelCount: project.panels?.length ?? 0,
  });
});

app.get('/api/hermes/status', (req, res) => {
  const origin = resolveRequestOrigin(req);
  const project = mcpState.getSyncedProject();
  return res.json({
    ok: true,
    skillName: HERMES_SKILL_NAME,
    mcpServerKey: HERMES_MCP_SERVER_KEY,
    version: HERMES_APP_VERSION,
    mcpUrl: `${origin}/mcp`,
    skillUrl: `${origin}/hermes/SKILL.md`,
    configUrl: `${origin}/hermes/config.yaml`,
    syncedAt: mcpState.getSyncedAt(),
    title: project.title,
    nodeCount: project.nodes.length,
    panelCount: project.panels?.length ?? 0,
  });
});

// Direct Hermes Agent installable SKILL.md & config.yaml endpoints
app.get('/hermes/SKILL.md', (req, res) => {
  const origin = resolveRequestOrigin(req);
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.send(buildHermesSkillMarkdown(origin));
});

app.get('/hermes/config.yaml', (req, res) => {
  const origin = resolveRequestOrigin(req);
  res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.send(buildHermesMcpConfigYaml(origin));
});

// Streamable HTTP MCP Endpoint (JSON-RPC 2.0) for Hermes Agent `mcp_servers`
app.options('/mcp', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id');
  res.status(204).end();
});

app.get('/mcp', (req, res) => {
  const origin = resolveRequestOrigin(req);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.json({
    name: HERMES_SKILL_NAME,
    version: HERMES_APP_VERSION,
    transport: 'streamable-http',
    protocolVersion: '2025-03-26',
    mcpEndpoint: `${origin}/mcp`,
    skillUrl: `${origin}/hermes/SKILL.md`,
    tools: MCP_TOOLS.map((t) => t.name),
    resources: MCP_RESOURCES.map((r) => r.uri),
    prompts: MCP_PROMPTS.map((p) => p.name),
  });
});

app.post('/mcp', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const origin = resolveRequestOrigin(req);
  const requestScopedState = {
    ...mcpState,
    getBaseUrl: () => origin,
  };

  const payload = req.body as JsonRpcRequest | JsonRpcRequest[];
  if (Array.isArray(payload)) {
    const responses = payload
      .map((item) => handleMcpJsonRpc(item, requestScopedState))
      .filter((r): r is NonNullable<typeof r> => r !== null);
    if (responses.length === 0) {
      return res.status(202).end();
    }
    return res.json(responses);
  }

  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error: expected JSON-RPC 2.0 object.' },
    });
  }

  const response = handleMcpJsonRpc(payload, requestScopedState);
  if (response === null) {
    return res.status(202).end();
  }
  return res.json(response);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8's @vite/client calls transport.connect(...) unconditionally without a catch,
    // which throws an unhandled "WebSocket closed without opened." rejection when HMR/WS is off.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code.replace(
          /transport\.connect\s*\(\s*createHMRHandler\s*\(\s*handleMessage\s*\)\s*\)\s*;/,
          '/* HMR WebSocket connection disabled */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(patched);
      } catch (err) {
        return next(err);
      }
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
    console.log(`AI Video Workflow Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
