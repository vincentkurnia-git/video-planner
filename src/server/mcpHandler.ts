import type {
  AspectRatio,
  IdeaNodeData,
  SceneNodeData,
  ShotNodeData,
  VideoCategory,
  VideoProject,
  VisualStyleNodeData,
  VisualStylePreset,
} from '../types/studio';
import { createSampleTravelerProject, getBuiltInTemplates } from '../data/templates';
import { createWorkflowNode } from '../engine/nodeRegistry';
import {
  buildAiConceptSpec,
  exportAiConceptJson,
  exportAiConceptMarkdown,
} from '../engine/aiConceptExporter';
import { buildProjectPromptLibrary } from '../engine/promptCompiler';
import { createStarterStoryboardPanels } from '../engine/panelEngine';
import {
  HERMES_APP_VERSION,
  HERMES_SKILL_NAME,
  buildHermesSkillMarkdown,
} from '../engine/hermesPackage';

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export interface McpRuntimeState {
  getSyncedProject: () => VideoProject;
  getSyncedAt: () => string | null;
  setSyncedProject: (project: VideoProject) => void;
  getBaseUrl: () => string;
}

const MCP_PROTOCOL_VERSION = '2025-03-26';

export const MCP_TOOLS = [
  {
    name: 'get_synced_concept',
    description:
      'Retrieve the active video concept synced from AI Video Workflow Studio, including ordered storyboard panels (Panel 01 to N), concept nodes, functional connections, and image references.',
    inputSchema: {
      type: 'object',
      properties: {
        format: {
          type: 'string',
          enum: ['markdown', 'json'],
          description: 'Return format (default: markdown).',
        },
        includeInlineImages: {
          type: 'boolean',
          description: 'When format is json, whether to embed base64 image data URLs (default: false).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'compile_concept_handoff',
    description:
      'Compile the synced studio concept (or a provided VideoProject JSON object) into a complete AI-ready Markdown or JSON production breakdown file.',
    inputSchema: {
      type: 'object',
      properties: {
        format: {
          type: 'string',
          enum: ['markdown', 'json'],
          description: 'Output format (default: markdown).',
        },
        project: {
          type: 'object',
          description: 'Optional full VideoProject payload. If omitted, uses the currently synced studio project.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'generate_universal_prompts',
    description:
      'Compile universal, platform-agnostic Image Prompts and Video Prompts from the currently synced video concept.',
    inputSchema: {
      type: 'object',
      properties: {
        categoryFilter: {
          type: 'string',
          description: 'Optional filter such as "Image Generation", "Video Generation", "Character", "Environment", or "Audio".',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_workflow_templates',
    description:
      'List all built-in video concept workflow templates available in AI Video Workflow Studio.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'create_video_concept_plan',
    description:
      'Create a structured multi-panel video concept plan from a short brief and return its complete AI-ready Markdown breakdown and JSON spec. Optionally syncs it as the active concept.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Video project title.' },
        concept: { type: 'string', description: 'Core video idea or premise.' },
        category: {
          type: 'string',
          description: 'Video category (e.g. "Cinematic Short Film", "TikTok / Reels / Shorts", "Advertisement / Commercial", "Animation").',
        },
        aspectRatio: {
          type: 'string',
          enum: ['16:9', '9:16', '1:1', '4:5', '21:9'],
          description: 'Target aspect ratio (default: 16:9).',
        },
        durationSec: {
          type: 'number',
          description: 'Estimated total duration in seconds (default: 30).',
        },
        visualStyle: {
          type: 'string',
          description: 'Visual aesthetic description (e.g. "Cinematic", "Anime", "Minimalist").',
        },
        panelBeats: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional ordered list of story beats from beginning to end (creates one sequential panel per beat).',
        },
        syncAsActive: {
          type: 'boolean',
          description: 'If true, stores this generated plan as the active synced concept on the MCP server.',
        },
      },
      required: ['title', 'concept'],
      additionalProperties: false,
    },
  },
];

export const MCP_RESOURCES = [
  {
    uri: 'studio://concept/current.md',
    name: 'Active Video Concept Handoff (Markdown)',
    description: 'Complete AI-ready Markdown breakdown of the currently synced video concept.',
    mimeType: 'text/markdown',
  },
  {
    uri: 'studio://concept/current.json',
    name: 'Active Video Concept Spec (JSON)',
    description: 'Structured JSON specification of panels, nodes, functional edges, and prompts.',
    mimeType: 'application/json',
  },
  {
    uri: 'studio://skill/SKILL.md',
    name: 'Hermes Agent SKILL.md',
    description: 'Installable Hermes Agent skill instructions for AI Video Workflow Studio.',
    mimeType: 'text/markdown',
  },
];

export const MCP_PROMPTS = [
  {
    name: 'breakdown-video-concept',
    description:
      'Break down the active AI Video Workflow Studio concept into a panel-by-panel production schedule, continuity bible, and universal Image & Video prompts.',
    arguments: [
      {
        name: 'focus',
        description: 'Optional focus area (e.g. "cinematography", "social-short", "animation").',
        required: false,
      },
    ],
  },
];

export function createInMemoryMcpState(baseUrl = 'http://localhost:3000'): McpRuntimeState {
  let syncedProject: VideoProject = createSampleTravelerProject();
  let syncedAt: string | null = null;

  return {
    getSyncedProject: () => syncedProject,
    getSyncedAt: () => syncedAt,
    setSyncedProject: (project: VideoProject) => {
      syncedProject = project;
      syncedAt = new Date().toISOString();
    },
    getBaseUrl: () => baseUrl,
  };
}

const VALID_VISUAL_STYLES: VisualStylePreset[] = [
  'Realistic',
  'Photorealistic',
  'Cinematic',
  'Anime',
  '3D Animation',
  'Pixar-inspired 3D aesthetic',
  'Cartoon',
  'Documentary',
  'Cyberpunk',
  'Fantasy',
  'Vintage',
  'Commercial photography',
  'Minimalist',
  'Custom style',
];

function resolveVisualStylePreset(raw: unknown): { preset: VisualStylePreset; customNotes: string } {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { preset: 'Cinematic', customNotes: '' };
  }
  const trimmed = raw.trim();
  const matched = VALID_VISUAL_STYLES.find((s) => s.toLowerCase() === trimmed.toLowerCase());
  if (matched) {
    return { preset: matched, customNotes: '' };
  }
  return { preset: 'Custom style', customNotes: trimmed };
}

function buildGeneratedConceptProject(args: Record<string, unknown>): VideoProject {
  const title =
    typeof args.title === 'string' && args.title.trim()
      ? args.title.trim()
      : 'Untitled Video Concept';
  const concept =
    typeof args.concept === 'string' && args.concept.trim()
      ? args.concept.trim()
      : title;
  const category = (
    typeof args.category === 'string' && args.category.trim()
      ? args.category.trim()
      : 'Cinematic Short Film'
  ) as VideoCategory;
  const aspectRatio = (
    typeof args.aspectRatio === 'string' &&
    ['16:9', '9:16', '1:1', '4:5', '21:9'].includes(args.aspectRatio)
      ? args.aspectRatio
      : '16:9'
  ) as AspectRatio;
  const durationSec =
    typeof args.durationSec === 'number' && Number.isFinite(args.durationSec) && args.durationSec > 0
      ? Math.round(args.durationSec)
      : 30;
  const { preset: visualStylePreset, customNotes: customStyleNotes } = resolveVisualStylePreset(
    args.visualStyle
  );
  const styleLabel = customStyleNotes || visualStylePreset;

  const now = new Date().toISOString();
  const rawBeats = Array.isArray(args.panelBeats)
    ? args.panelBeats.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
    : [];

  const starterPanels = createStarterStoryboardPanels();
  const panels =
    rawBeats.length > 0
      ? rawBeats.map((beat, idx) => ({
          id: `mcp-panel-${idx + 1}`,
          order: idx + 1,
          title: `Panel ${String(idx + 1).padStart(2, '0')}`,
          summary: beat.trim(),
          position: { x: 40 + idx * 460, y: 40 },
          width: 400,
          height: 460,
        }))
      : starterPanels;

  const ideaNode = createWorkflowNode('idea', { x: 64, y: 110 });
  ideaNode.label = `Idea: ${title}`;
  ideaNode.panelId = panels[0]?.id;
  ideaNode.data = {
    ...(ideaNode.data as IdeaNodeData),
    videoTitle: title,
    mainConcept: concept,
    genre: category,
    mood: styleLabel,
  };

  const styleNode = createWorkflowNode('visual_style', { x: 64, y: 240 });
  styleNode.label = `Visual Style: ${styleLabel}`;
  styleNode.panelId = panels[0]?.id;
  styleNode.data = {
    ...(styleNode.data as VisualStyleNodeData),
    stylePreset: visualStylePreset,
    customStyleNotes,
  };

  const perPanelSec = Math.max(4, Math.min(6, Math.round(durationSec / panels.length)));
  const sceneNodes = panels.map((panel, idx) => {
    const scene = createWorkflowNode('scene', {
      x: panel.position.x + 24,
      y: panel.position.y + 84,
    });
    scene.label = `Scene ${idx + 1}: ${panel.title}`;
    scene.panelId = panel.id;
    scene.data = {
      ...(scene.data as SceneNodeData),
      sceneNumber: idx + 1,
      sceneTitle: panel.summary || panel.title,
      sceneDescription:
        panel.summary ||
        `Visual beat ${idx + 1} for "${title}" following the core concept: ${concept}`,
      estimatedDurationSec: perPanelSec,
    };
    return scene;
  });

  const shotNodes = panels.map((panel, idx) => {
    const parentScene = sceneNodes[idx];
    const beat =
      panel.summary ||
      `Visual beat ${idx + 1} for "${title}" following the core concept: ${concept}`;
    const shot = createWorkflowNode('shot', {
      x: panel.position.x + 24,
      y: panel.position.y + 240,
    });
    shot.label = `Shot ${idx + 1}.1: ${panel.title}`;
    shot.panelId = panel.id;
    shot.data = {
      ...(shot.data as ShotNodeData),
      shotNumber: `${idx + 1}.1`,
      parentSceneNodeId: parentScene.id,
      parentSceneLabel: parentScene.label,
      shotDescription: beat,
      subject: title,
      motionDescription: `Smooth cinematic progression depicting ${beat}`,
      durationSec: perPanelSec,
    };
    return shot;
  });

  const nodes = [ideaNode, styleNode, ...sceneNodes, ...shotNodes];
  const edges = [
    ...sceneNodes.map((scene, idx) => ({
      id: `mcp-edge-scene-${idx + 1}`,
      source: idx === 0 ? ideaNode.id : sceneNodes[idx - 1].id,
      target: scene.id,
      kind: 'flow' as const,
    })),
    ...shotNodes.map((shot, idx) => ({
      id: `mcp-edge-shot-${idx + 1}`,
      source: sceneNodes[idx].id,
      target: shot.id,
      kind: 'flow' as const,
    })),
    ...shotNodes.map((shot, idx) => ({
      id: `mcp-edge-style-${idx + 1}`,
      source: styleNode.id,
      target: shot.id,
      kind: 'reference' as const,
    })),
  ];

  return {
    id: `mcp-project-${Date.now()}`,
    title,
    category,
    concept,
    targetPlatform: 'Universal',
    targetAudience: 'General audience',
    preferredVisualStyle: visualStylePreset,
    estimatedDurationSec: durationSec,
    aspectRatio,
    language: 'English',
    complexity: 'Standard',
    panels,
    nodes,
    edges,
    assets: [],
    savedPrompts: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Pure JSON-RPC 2.0 Model Context Protocol (MCP) request dispatcher compatible
 * with Hermes Agent's remote Streamable HTTP MCP client.
 */
export function handleMcpJsonRpc(
  req: JsonRpcRequest,
  state: McpRuntimeState
): JsonRpcResponse | null {
  const id = req.id !== undefined ? req.id : null;
  const method = req.method;

  if (!method || typeof method !== 'string') {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32600, message: 'Invalid JSON-RPC request: missing method.' },
    };
  }

  // Notifications without an id require no JSON-RPC response body
  if (method === 'notifications/initialized' || method.startsWith('notifications/')) {
    return null;
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: HERMES_SKILL_NAME,
          version: HERMES_APP_VERSION,
        },
        instructions:
          'Connected to AI Video Workflow Studio. Call get_synced_concept to inspect the user’s live video concept, sequential storyboard panels, and universal Image & Video prompts.',
      },
    };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (method === 'tools/call') {
    const params = req.params ?? {};
    const toolName = typeof params.name === 'string' ? params.name : '';
    const args =
      params.arguments && typeof params.arguments === 'object'
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (toolName === 'get_synced_concept') {
      const project = state.getSyncedProject();
      const format = args.format === 'json' ? 'json' : 'markdown';
      const includeInlineImages = Boolean(args.includeInlineImages);
      const text =
        format === 'json'
          ? exportAiConceptJson(project, { includeInlineImages })
          : exportAiConceptMarkdown(project);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text }],
          structuredContent: buildAiConceptSpec(project, { includeInlineImages }),
        },
      };
    }

    if (toolName === 'compile_concept_handoff') {
      const candidate =
        args.project &&
        typeof args.project === 'object' &&
        Array.isArray((args.project as VideoProject).nodes)
          ? (args.project as VideoProject)
          : state.getSyncedProject();
      const format = args.format === 'json' ? 'json' : 'markdown';
      const text =
        format === 'json'
          ? exportAiConceptJson(candidate, { includeInlineImages: false })
          : exportAiConceptMarkdown(candidate);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text }],
        },
      };
    }

    if (toolName === 'generate_universal_prompts') {
      const project = state.getSyncedProject();
      const allPrompts = buildProjectPromptLibrary(project);
      const filter =
        typeof args.categoryFilter === 'string' ? args.categoryFilter.trim().toLowerCase() : '';
      const filtered = filter
        ? allPrompts.filter(
            (p) =>
              p.category.toLowerCase().includes(filter) ||
              p.platform.toLowerCase().includes(filter) ||
              p.title.toLowerCase().includes(filter)
          )
        : allPrompts;

      const formatted = filtered
        .map(
          (p, i) =>
            `### ${i + 1}. ${p.title} (${p.platform} · ${p.category})\nScope: ${p.sceneRef}\n\n${p.promptText}${
              p.negativeText ? `\n\nAvoid: ${p.negativeText}` : ''
            }`
        )
        .join('\n\n---\n\n');

      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text:
                filtered.length > 0
                  ? `# Universal Prompts for "${project.title}"\n\n${formatted}`
                  : `No prompts matched filter "${filter}".`,
            },
          ],
          structuredContent: {
            projectTitle: project.title,
            count: filtered.length,
            prompts: filtered,
          },
        },
      };
    }

    if (toolName === 'list_workflow_templates') {
      const templates = getBuiltInTemplates().map((tpl) => ({
        id: tpl.id,
        name: tpl.name,
        category: tpl.category,
        description: tpl.description,
        aspectRatio: tpl.aspectRatio,
        estimatedDurationSec: tpl.estimatedDurationSec,
        nodeCount: tpl.nodes.length,
      }));
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(templates, null, 2) }],
          structuredContent: { templates },
        },
      };
    }

    if (toolName === 'create_video_concept_plan') {
      if (typeof args.title !== 'string' || !args.title.trim()) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: 'Missing required argument: title' }],
          },
        };
      }
      const generated = buildGeneratedConceptProject(args);
      if (args.syncAsActive) {
        state.setSyncedProject(generated);
      }
      const markdown = exportAiConceptMarkdown(generated);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: markdown }],
          structuredContent: buildAiConceptSpec(generated, { includeInlineImages: false }),
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown MCP tool: ${toolName}` },
    };
  }

  if (method === 'resources/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { resources: MCP_RESOURCES },
    };
  }

  if (method === 'resources/read') {
    const uri = typeof req.params?.uri === 'string' ? req.params.uri : '';
    const project = state.getSyncedProject();

    if (uri === 'studio://concept/current.md') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'text/markdown',
              text: exportAiConceptMarkdown(project),
            },
          ],
        },
      };
    }

    if (uri === 'studio://concept/current.json') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: exportAiConceptJson(project, { includeInlineImages: false }),
            },
          ],
        },
      };
    }

    if (uri === 'studio://skill/SKILL.md') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'text/markdown',
              text: buildHermesSkillMarkdown(state.getBaseUrl()),
            },
          ],
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown resource URI: ${uri}` },
    };
  }

  if (method === 'prompts/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { prompts: MCP_PROMPTS },
    };
  }

  if (method === 'prompts/get') {
    const name = typeof req.params?.name === 'string' ? req.params.name : '';
    if (name !== 'breakdown-video-concept') {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: `Unknown MCP prompt: ${name}` },
      };
    }
    const promptArgs =
      req.params?.arguments && typeof req.params.arguments === 'object'
        ? (req.params.arguments as Record<string, unknown>)
        : {};
    const focus = typeof promptArgs.focus === 'string' ? promptArgs.focus.trim() : '';
    const project = state.getSyncedProject();
    const handoff = exportAiConceptMarkdown(project);

    return {
      jsonrpc: '2.0',
      id,
      result: {
        description: `Complete production breakdown prompt for "${project.title}"`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `${
                focus ? `Focus specifically on: ${focus}.\n\n` : ''
              }Break down the following AI Video Workflow Studio concept into a panel-by-panel shot schedule, character & world continuity bible, universal Image Prompts, universal 4–6s Video Prompts, and audio/transition plan:\n\n${handoff}`,
            },
          },
        ],
      },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}
