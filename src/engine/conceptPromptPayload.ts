import type {
  ImageToolTarget,
  PromptLibraryCategory,
  SavedPromptOverride,
  VideoProject,
  VideoToolTarget,
} from '../types/studio';
import { resolveNodeImage } from './workflowEngine';
import { normalizePanelOrder } from './panelEngine';

export interface ConceptNodeImageAttachment {
  nodeLabel: string;
  category: string;
  mimeType: string;
  base64Data: string;
}

export interface GenerateConceptPromptsPayload {
  projectTitle: string;
  projectConcept: string;
  aspectRatio: string;
  estimatedDurationSec: number;
  preferredVisualStyle: string;
  videoPlatform?: VideoToolTarget;
  imagePlatform?: ImageToolTarget;
  extraDirection: string;
  panels: Array<{
    id: string;
    order: number;
    title: string;
    summary?: string;
    nodeIds: string[];
  }>;
  nodes: Array<{
    id: string;
    category: string;
    label: string;
    panelId?: string;
    data: Record<string, unknown>;
    hasImage: boolean;
    imageName?: string;
  }>;
  edges: Array<{
    source: string;
    target: string;
    kind: string;
  }>;
  images: ConceptNodeImageAttachment[];
}

export interface GeneratedConceptPromptItem {
  title: string;
  category: PromptLibraryCategory;
  platform: string;
  sceneRef: string;
  promptText: string;
  negativeText?: string;
  referenceNotes?: string;
}

export interface GenerateConceptPromptsResult {
  conceptSummary: string;
  prompts: GeneratedConceptPromptItem[];
}

/**
 * Safely extracts MIME type and base64 payload from an image data URL.
 */
export function parseImageDataUrl(
  dataUrl: string
): { mimeType: string; base64Data: string } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const base64Data = match[2].replace(/\s+/g, '');
  if (!base64Data) return null;
  return { mimeType, base64Data };
}

/**
 * Builds the structured payload sent to POST /api/ai/generate-prompts from all
 * ordered panels, nodes, connections, and up to 4 uploaded node reference images.
 */
export function buildConceptPromptPayload(params: {
  project: VideoProject;
  videoPlatform?: VideoToolTarget;
  imagePlatform?: ImageToolTarget;
  extraDirection?: string;
  maxImages?: number;
}): GenerateConceptPromptsPayload {
  const {
    project,
    videoPlatform = 'Generic',
    imagePlatform = 'Generic',
    extraDirection = '',
    maxImages = 4,
  } = params;

  const images: ConceptNodeImageAttachment[] = [];

  const nodes = project.nodes.map((node) => {
    const img = resolveNodeImage(node, project.assets);
    if (img && images.length < maxImages) {
      const parsed = parseImageDataUrl(img.url);
      if (parsed) {
        images.push({
          nodeLabel: node.label,
          category: node.category,
          mimeType: parsed.mimeType,
          base64Data: parsed.base64Data,
        });
      }
    }

    return {
      id: node.id,
      category: node.category,
      label: node.label,
      panelId: node.panelId,
      data: node.data as unknown as Record<string, unknown>,
      hasImage: Boolean(img),
      imageName: img?.name,
    };
  });

  const panels = normalizePanelOrder(project.panels ?? []).map((panel) => ({
    id: panel.id,
    order: panel.order,
    title: panel.title,
    summary: panel.summary || undefined,
    nodeIds: project.nodes.filter((n) => n.panelId === panel.id).map((n) => n.id),
  }));

  return {
    projectTitle: project.title,
    projectConcept: project.concept,
    aspectRatio: project.aspectRatio,
    estimatedDurationSec: project.estimatedDurationSec,
    preferredVisualStyle: project.preferredVisualStyle,
    videoPlatform,
    imagePlatform,
    extraDirection: extraDirection.trim(),
    panels,
    nodes,
    edges: project.edges.map((e) => ({
      source: e.source,
      target: e.target,
      kind: e.kind,
    })),
    images,
  };
}

/**
 * Converts AI-generated concept prompts into SavedPromptOverride items stored on the project.
 */
export function mapGeneratedPromptsToSavedItems(
  items: GeneratedConceptPromptItem[],
  timestamp = new Date().toISOString()
): SavedPromptOverride[] {
  const stamp = Date.now();
  return items.map((item, index) => ({
    id: `ai-concept-prompt-${stamp}-${index}`,
    sourceNodeId: '',
    category: item.category,
    title: item.title,
    platform: item.platform || 'General',
    promptText: item.promptText,
    negativeText: item.negativeText || '',
    sceneRef: item.sceneRef || 'AI Generated from Concept',
    updatedAt: timestamp,
    isCustom: true,
  }));
}
