import type {
  ImageToolTarget,
  VideoProject,
  VideoToolTarget,
  WorkflowNode,
} from '../types/studio';
import { NODE_DEFINITIONS } from './nodeRegistry';
import { formatPanelNumber, normalizePanelOrder } from './panelEngine';
import { buildProjectPromptLibrary } from './promptCompiler';
import { resolveNodeImage } from './workflowEngine';

export interface AiConceptNodeExport {
  id: string;
  type: string;
  category: string;
  label: string;
  fields: Record<string, unknown>;
  referenceImage?: {
    name: string;
    mimeType?: string;
    dataUrl?: string;
  };
}

export interface AiConceptPanelExport {
  panelNumber: string;
  order: number;
  title: string;
  summary: string;
  nodes: AiConceptNodeExport[];
}

export interface AiConceptSpecV1 {
  schema: 'ai-video-concept-spec/v1';
  exportedAt: string;
  aiInstructions: {
    role: string;
    objective: string;
    workflowSteps: string[];
    continuityRules: string[];
  };
  project: {
    title: string;
    concept: string;
    category: string;
    targetPlatform: string;
    targetAudience: string;
    aspectRatio: string;
    estimatedDurationSec: number;
    preferredVisualStyle: string;
    language: string;
    targetVideoGenerator: VideoToolTarget;
    targetImageGenerator: ImageToolTarget;
  };
  storyboardPanels: AiConceptPanelExport[];
  unassignedNodes: AiConceptNodeExport[];
  connections: Array<{
    fromId: string;
    fromLabel: string;
    toId: string;
    toLabel: string;
    kind: string;
    label?: string;
  }>;
  referenceImages: Array<{
    nodeId: string;
    nodeLabel: string;
    nodeType: string;
    panelNumber?: string;
    panelTitle?: string;
    imageName: string;
    includedInlineData: boolean;
  }>;
  prompts: Array<{
    title: string;
    category: string;
    platform: string;
    sceneRef: string;
    promptText: string;
    negativeText?: string;
    referenceNotes?: string;
  }>;
}

export interface ExportAiConceptOptions {
  videoPlatform?: VideoToolTarget;
  imagePlatform?: ImageToolTarget;
  includeInlineImages?: boolean;
  exportedAt?: string;
}

/**
 * Strips empty strings, empty arrays, and noisy UI-only keys from a node's data
 * so the receiving AI gets high-signal creative intent without clutter.
 */
function extractCleanNodeFields(node: WorkflowNode): Record<string, unknown> {
  const raw = node.data as unknown as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (key === 'referenceImageAssetId' || key === 'storyboardImageAssetId') continue;
    if (value === null || value === undefined) continue;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length > 0) cleaned[key] = trimmed;
    } else if (Array.isArray(value)) {
      const nonEmpty = value.filter((item) => {
        if (typeof item === 'string') return item.trim().length > 0;
        if (item && typeof item === 'object') {
          return Object.values(item as Record<string, unknown>).some(
            (v) => typeof v === 'string' && v.trim().length > 0
          );
        }
        return Boolean(item);
      });
      if (nonEmpty.length > 0) cleaned[key] = nonEmpty;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

function humanizeFieldKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (ch) => ch.toUpperCase());
}

function formatFieldValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          if ('timeRange' in obj && 'action' in obj) {
            return `${String(obj.timeRange)}: ${String(obj.action)}`;
          }
          return JSON.stringify(obj);
        }
        return String(item);
      })
      .join('; ');
  }
  return String(value);
}

function extractMimeType(dataUrl: string): string | undefined {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(dataUrl.trim());
  return match ? match[1].toLowerCase() : undefined;
}

function serializeNode(
  node: WorkflowNode,
  project: VideoProject,
  includeInlineImages: boolean
): AiConceptNodeExport {
  const def = NODE_DEFINITIONS[node.category];
  const img = resolveNodeImage(node, project.assets);
  return {
    id: node.id,
    type: def?.title ?? node.category,
    category: node.category,
    label: node.label,
    fields: extractCleanNodeFields(node),
    referenceImage: img
      ? {
          name: img.name,
          mimeType: extractMimeType(img.url),
          ...(includeInlineImages ? { dataUrl: img.url } : {}),
        }
      : undefined,
  };
}

/**
 * Builds a structured, machine-readable AI Video Concept Specification (v1)
 * designed to be uploaded directly to an AI model or video-generation agent
 * so it can break down the concept and generate video clips from beginning to end.
 */
export function buildAiConceptSpec(
  project: VideoProject,
  options: ExportAiConceptOptions = {}
): AiConceptSpecV1 {
  const videoPlatform = options.videoPlatform ?? 'Generic';
  const imagePlatform = options.imagePlatform ?? 'Generic';
  const includeInlineImages = options.includeInlineImages ?? false;
  const exportedAt = options.exportedAt ?? new Date().toISOString();

  const orderedPanels = normalizePanelOrder(project.panels ?? []);
  const panelById = new Map(orderedPanels.map((p) => [p.id, p]));
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));

  const storyboardPanels: AiConceptPanelExport[] = orderedPanels.map((panel) => {
    const members = project.nodes.filter((n) => n.panelId === panel.id);
    return {
      panelNumber: formatPanelNumber(panel.order),
      order: panel.order,
      title: panel.title,
      summary: panel.summary?.trim() || '',
      nodes: members.map((n) => serializeNode(n, project, includeInlineImages)),
    };
  });

  const unassignedNodes: AiConceptNodeExport[] = project.nodes
    .filter((n) => !n.panelId || !panelById.has(n.panelId))
    .map((n) => serializeNode(n, project, includeInlineImages));

  const connections = project.edges.map((e) => ({
    fromId: e.source,
    fromLabel: nodeById.get(e.source)?.label ?? e.source,
    toId: e.target,
    toLabel: nodeById.get(e.target)?.label ?? e.target,
    kind: e.kind,
    ...(e.label ? { label: e.label } : {}),
  }));

  const referenceImages = project.nodes
    .map((node) => {
      const img = resolveNodeImage(node, project.assets);
      if (!img) return null;
      const panel = node.panelId ? panelById.get(node.panelId) : undefined;
      return {
        nodeId: node.id,
        nodeLabel: node.label,
        nodeType: NODE_DEFINITIONS[node.category]?.title ?? node.category,
        ...(panel
          ? { panelNumber: formatPanelNumber(panel.order), panelTitle: panel.title }
          : {}),
        imageName: img.name,
        includedInlineData: includeInlineImages,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const prompts = buildProjectPromptLibrary(project, videoPlatform, imagePlatform).map(
    (entry) => ({
      title: entry.title,
      category: entry.category,
      platform: entry.platform,
      sceneRef: entry.sceneRef,
      promptText: entry.promptText,
      ...(entry.negativeText ? { negativeText: entry.negativeText } : {}),
      ...(entry.referenceNotes ? { referenceNotes: entry.referenceNotes } : {}),
    })
  );

  const hasPanels = storyboardPanels.length > 0;

  const isGeneralImage = imagePlatform === 'Generic';
  const isGeneralVideo = videoPlatform === 'Generic';
  const imageTargetPhrase = isGeneralImage
    ? 'universal image prompts/keyframes'
    : `${imagePlatform} keyframes`;
  const videoTargetPhrase = isGeneralVideo
    ? 'universal video prompts/clips'
    : `${videoPlatform} video prompts/clips`;

  return {
    schema: 'ai-video-concept-spec/v1',
    exportedAt,
    aiInstructions: {
      role: 'AI Video Director, Storyboard Breakdown Producer, and Generative Image & Video Prompt Engineer',
      objective: hasPanels
        ? `Analyze this complete video concept organized into ${storyboardPanels.length} sequential panels (from Panel 01 to Panel ${formatPanelNumber(storyboardPanels.length)}), produce a shot-by-shot production breakdown, and generate ready-to-run ${imageTargetPhrase} and ${videoTargetPhrase} in exact chronological order.`
        : `Analyze this complete video concept, organize it into a chronological shot-by-shot production breakdown, and generate ready-to-run ${imageTargetPhrase} and ${videoTargetPhrase}.`,
      workflowSteps: [
        '1. Review the project metadata, creative concept, visual style, characters, and environments.',
        hasPanels
          ? '2. Follow the sequential storyboard panels strictly from Panel 01 (Beginning) through the final Panel (Ending).'
          : '2. Break the concept into chronological beats/shots from opening hook to closing frame.',
        isGeneralImage
          ? `3. Write or generate universal, platform-agnostic keyframe image prompts (${project.aspectRatio}) in natural language.`
          : `3. Write or generate consistent keyframe image prompts formatted for ${imagePlatform} (${project.aspectRatio}).`,
        isGeneralVideo
          ? '4. Write or generate universal, platform-agnostic 4–6 second video prompts specifying framing, camera move, subject action, lighting, and transitions.'
          : `4. Write or generate 4–6 second motion/video prompts formatted for ${videoPlatform}, specifying framing, camera move, subject action, lighting, and transitions.`,
        '5. Include audio, dialogue/VO, SFX, and pacing notes so clips assemble cleanly into the target duration.',
      ],
      continuityRules: [
        'Preserve character appearance, wardrobe, lighting palette, and world details across every panel and shot.',
        `Maintain ${project.aspectRatio} aspect ratio and "${project.preferredVisualStyle}" visual style throughout.`,
        'Honor any visual reference images attached to specific nodes or panels.',
      ],
    },
    project: {
      title: project.title,
      concept: project.concept,
      category: project.category,
      targetPlatform: project.targetPlatform,
      targetAudience: project.targetAudience,
      aspectRatio: project.aspectRatio,
      estimatedDurationSec: project.estimatedDurationSec,
      preferredVisualStyle: project.preferredVisualStyle,
      language: project.language,
      targetVideoGenerator: videoPlatform,
      targetImageGenerator: imagePlatform,
    },
    storyboardPanels,
    unassignedNodes,
    connections,
    referenceImages,
    prompts,
  };
}

/**
 * Exports the AI-ready structured JSON specification file (.json).
 */
export function exportAiConceptJson(
  project: VideoProject,
  options: ExportAiConceptOptions = {}
): string {
  return JSON.stringify(buildAiConceptSpec(project, options), null, 2);
}

/**
 * Exports a clean, self-contained AI Handoff Markdown file (.md) ready to upload
 * or paste directly into ChatGPT, Claude, Gemini, or any AI video breakdown agent.
 */
export function exportAiConceptMarkdown(
  project: VideoProject,
  options: ExportAiConceptOptions = {}
): string {
  const spec = buildAiConceptSpec(project, { ...options, includeInlineImages: false });
  const lines: string[] = [];

  lines.push(`# AI VIDEO CONCEPT INPUT — ${spec.project.title}`);
  lines.push('');
  const targetSummary =
    spec.project.targetVideoGenerator === 'Generic' &&
    spec.project.targetImageGenerator === 'Generic'
      ? 'Format: **Universal Image & Video Prompts**'
      : `Target Video AI: **${spec.project.targetVideoGenerator}** · Target Image AI: **${spec.project.targetImageGenerator}**`;
  lines.push(
    `> Schema: \`${spec.schema}\` · ${targetSummary} · Aspect Ratio: **${spec.project.aspectRatio}** · Est. Duration: **${spec.project.estimatedDurationSec}s**`
  );
  lines.push('');

  lines.push('## AI INSTRUCTIONS (READ FIRST)');
  lines.push('');
  lines.push(`**Role:** ${spec.aiInstructions.role}`);
  lines.push('');
  lines.push(`**Objective:** ${spec.aiInstructions.objective}`);
  lines.push('');
  lines.push('### Required Breakdown & Generation Steps');
  for (const step of spec.aiInstructions.workflowSteps) {
    lines.push(`- ${step}`);
  }
  lines.push('');
  lines.push('### Continuity Rules');
  for (const rule of spec.aiInstructions.continuityRules) {
    lines.push(`- ${rule}`);
  }
  lines.push('');

  lines.push('## PROJECT BRIEF');
  lines.push('');
  lines.push(`- **Title:** ${spec.project.title}`);
  lines.push(`- **Category:** ${spec.project.category}`);
  if (spec.project.concept) {
    lines.push(`- **Core Concept:** ${spec.project.concept}`);
  }
  lines.push(`- **Visual Style:** ${spec.project.preferredVisualStyle}`);
  lines.push(`- **Target Platform:** ${spec.project.targetPlatform}`);
  lines.push(`- **Target Audience:** ${spec.project.targetAudience || 'General viewers'}`);
  lines.push(`- **Aspect Ratio:** ${spec.project.aspectRatio}`);
  lines.push(`- **Estimated Duration:** ${spec.project.estimatedDurationSec} seconds`);
  lines.push(`- **Language:** ${spec.project.language}`);
  lines.push('');

  const renderNodeMarkdown = (node: AiConceptNodeExport) => {
    lines.push(`#### [${node.type}] ${node.label}`);
    if (node.referenceImage) {
      lines.push(`- **Attached Reference Image:** \`${node.referenceImage.name}\``);
    }
    const entries = Object.entries(node.fields);
    if (entries.length === 0) {
      lines.push('- *(No additional fields entered)*');
    } else {
      for (const [k, v] of entries) {
        lines.push(`- **${humanizeFieldKey(k)}:** ${formatFieldValue(v)}`);
      }
    }
    lines.push('');
  };

  if (spec.storyboardPanels.length > 0) {
    lines.push(`## SEQUENTIAL STORYBOARD PANELS (BEGINNING TO END · ${spec.storyboardPanels.length} PANELS)`);
    lines.push('');
    for (const panel of spec.storyboardPanels) {
      lines.push(`### Panel ${panel.panelNumber} — ${panel.title}`);
      if (panel.summary) {
        lines.push(`> Beat Summary: ${panel.summary}`);
      }
      lines.push('');
      if (panel.nodes.length === 0) {
        lines.push('*(No concept nodes assigned to this panel yet)*');
        lines.push('');
      } else {
        for (const node of panel.nodes) {
          renderNodeMarkdown(node);
        }
      }
    }
  }

  if (spec.unassignedNodes.length > 0) {
    lines.push(
      spec.storyboardPanels.length > 0
        ? '## GLOBAL / SHARED CONCEPT NODES'
        : '## CONCEPT NODES'
    );
    lines.push('');
    for (const node of spec.unassignedNodes) {
      renderNodeMarkdown(node);
    }
  }

  if (spec.connections.length > 0) {
    lines.push('## CONCEPT FLOW & CONNECTIONS');
    lines.push('');
    for (const edge of spec.connections) {
      const labelSuffix = edge.label ? ` ("${edge.label}")` : '';
      lines.push(`- ${edge.fromLabel} → ${edge.toLabel} \`[${edge.kind}]\`${labelSuffix}`);
    }
    lines.push('');
  }

  if (spec.referenceImages.length > 0) {
    lines.push('## ATTACHED VISUAL REFERENCE IMAGES');
    lines.push('');
    lines.push('> Upload these reference images alongside this file when prompting a multimodal AI or image/video generator:');
    lines.push('');
    for (const ref of spec.referenceImages) {
      const panelNote = ref.panelNumber ? ` (Panel ${ref.panelNumber}: ${ref.panelTitle})` : '';
      lines.push(`- \`${ref.imageName}\` → **${ref.nodeLabel}** [${ref.nodeType}]${panelNote}`);
    }
    lines.push('');
  }

  if (spec.prompts.length > 0) {
    lines.push('## COMPILED & GENERATED PROMPTS (REFERENCE BASELINE)');
    lines.push('');
    for (const p of spec.prompts) {
      lines.push(`### ${p.title} (${p.category} · ${p.platform})`);
      if (p.sceneRef) {
        lines.push(`*Ref: ${p.sceneRef}*`);
      }
      lines.push('');
      lines.push('```text');
      lines.push(p.promptText);
      lines.push('```');
      if (p.negativeText) {
        lines.push(`- **Avoid:** ${p.negativeText}`);
      }
      if (p.referenceNotes) {
        lines.push(`- **Continuity:** ${p.referenceNotes}`);
      }
      lines.push('');
    }
  }

  return lines.join('\n').trim() + '\n';
}
