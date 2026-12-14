import type {
  AssetCategory,
  AudioNodeData,
  CharacterNodeData,
  ConnectionKind,
  EnvironmentNodeData,
  IdeaNodeData,
  MotionNodeData,
  NodeCategory,
  ProjectAsset,
  SceneNodeData,
  ShotNodeData,
  StoryNodeData,
  TransitionNodeData,
  VideoProject,
  VisualStyleNodeData,
  WorkflowEdge,
  WorkflowNode,
} from '../types/studio';
import { NODE_DEFINITIONS, ORDERED_PRODUCTION_CATEGORIES } from './nodeRegistry';

export interface ResolvedUpstreamContext {
  ideas: WorkflowNode<IdeaNodeData>[];
  stories: WorkflowNode<StoryNodeData>[];
  characters: WorkflowNode<CharacterNodeData>[];
  environments: WorkflowNode<EnvironmentNodeData>[];
  visualStyles: WorkflowNode<VisualStyleNodeData>[];
  scenes: WorkflowNode<SceneNodeData>[];
  shots: WorkflowNode<ShotNodeData>[];
  motions: WorkflowNode<MotionNodeData>[];
  audios: WorkflowNode<AudioNodeData>[];
  transitions: WorkflowNode<TransitionNodeData>[];
  directParentIds: string[];
}

/**
 * Walks the workflow graph backwards from a target node to gather all connected
 * upstream context (supporting multi-branch reuse such as one Character or Environment
 * connected to multiple Scenes/Shots).
 */
export function resolveUpstreamContext(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  targetNodeId: string
): ResolvedUpstreamContext {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const visited = new Set<string>();
  const directParentIds: string[] = [];

  const queue: string[] = [];
  for (const edge of edges) {
    if (edge.target === targetNodeId && !visited.has(edge.source)) {
      directParentIds.push(edge.source);
      queue.push(edge.source);
      visited.add(edge.source);
    }
  }

  // Also include explicitly linked references on Scene / Shot nodes
  const targetNode = nodeMap.get(targetNodeId);
  if (targetNode?.category === 'scene') {
    const sData = targetNode.data as SceneNodeData;
    for (const cid of sData.linkedCharacterNodeIds || []) {
      if (nodeMap.has(cid) && !visited.has(cid)) {
        visited.add(cid);
        queue.push(cid);
      }
    }
    if (sData.linkedEnvironmentNodeId && nodeMap.has(sData.linkedEnvironmentNodeId) && !visited.has(sData.linkedEnvironmentNodeId)) {
      visited.add(sData.linkedEnvironmentNodeId);
      queue.push(sData.linkedEnvironmentNodeId);
    }
  } else if (targetNode?.category === 'shot') {
    const shData = targetNode.data as ShotNodeData;
    if (shData.parentSceneNodeId && nodeMap.has(shData.parentSceneNodeId) && !visited.has(shData.parentSceneNodeId)) {
      visited.add(shData.parentSceneNodeId);
      queue.push(shData.parentSceneNodeId);
    }
  }

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const currentNode = nodeMap.get(currentId);

    for (const edge of edges) {
      if (edge.target === currentId && !visited.has(edge.source)) {
        visited.add(edge.source);
        queue.push(edge.source);
      }
    }

    if (currentNode?.category === 'scene') {
      const sData = currentNode.data as SceneNodeData;
      for (const cid of sData.linkedCharacterNodeIds || []) {
        if (nodeMap.has(cid) && !visited.has(cid)) {
          visited.add(cid);
          queue.push(cid);
        }
      }
      if (sData.linkedEnvironmentNodeId && nodeMap.has(sData.linkedEnvironmentNodeId) && !visited.has(sData.linkedEnvironmentNodeId)) {
        visited.add(sData.linkedEnvironmentNodeId);
        queue.push(sData.linkedEnvironmentNodeId);
      }
    } else if (currentNode?.category === 'shot') {
      const shData = currentNode.data as ShotNodeData;
      if (shData.parentSceneNodeId && nodeMap.has(shData.parentSceneNodeId) && !visited.has(shData.parentSceneNodeId)) {
        visited.add(shData.parentSceneNodeId);
        queue.push(shData.parentSceneNodeId);
      }
    }
  }

  const upstreamNodes = Array.from(visited)
    .map((id) => nodeMap.get(id))
    .filter((n): n is WorkflowNode => Boolean(n));

  return {
    ideas: upstreamNodes.filter((n) => n.category === 'idea') as WorkflowNode<IdeaNodeData>[],
    stories: upstreamNodes.filter((n) => n.category === 'story') as WorkflowNode<StoryNodeData>[],
    characters: upstreamNodes.filter((n) => n.category === 'character') as WorkflowNode<CharacterNodeData>[],
    environments: upstreamNodes.filter((n) => n.category === 'environment') as WorkflowNode<EnvironmentNodeData>[],
    visualStyles: upstreamNodes.filter((n) => n.category === 'visual_style') as WorkflowNode<VisualStyleNodeData>[],
    scenes: upstreamNodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[],
    shots: upstreamNodes.filter((n) => n.category === 'shot') as WorkflowNode<ShotNodeData>[],
    motions: upstreamNodes.filter((n) => n.category === 'motion') as WorkflowNode<MotionNodeData>[],
    audios: upstreamNodes.filter((n) => n.category === 'audio') as WorkflowNode<AudioNodeData>[],
    transitions: upstreamNodes.filter((n) => n.category === 'transition') as WorkflowNode<TransitionNodeData>[],
    directParentIds,
  };
}

/**
 * Finds all downstream dependent node IDs reachable from a modified source node.
 */
export function findDownstreamNodeIds(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  sourceNodeId: string
): string[] {
  const visited = new Set<string>();
  const queue: string[] = [sourceNodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.source === current && !visited.has(edge.target)) {
        visited.add(edge.target);
        queue.push(edge.target);
      }
    }
    // Also detect implicit references on Scene / Shot nodes
    for (const node of nodes) {
      if (visited.has(node.id) || node.id === sourceNodeId) continue;
      if (node.category === 'scene') {
        const sData = node.data as SceneNodeData;
        if (
          sData.linkedEnvironmentNodeId === current ||
          (sData.linkedCharacterNodeIds || []).includes(current)
        ) {
          visited.add(node.id);
          queue.push(node.id);
        }
      } else if (node.category === 'shot') {
        const shData = node.data as ShotNodeData;
        if (shData.parentSceneNodeId === current) {
          visited.add(node.id);
          queue.push(node.id);
        }
      }
    }
  }

  return Array.from(visited);
}

/**
 * Updates a node without overwriting downstream user edits; instead appends a gentle
 * staleNotice to dependent nodes so the user can review and sync intentionally.
 */
export function updateNodeWithDependencyNotice(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  nodeId: string,
  updater: (node: WorkflowNode) => WorkflowNode
): WorkflowNode[] {
  const sourceNode = nodes.find((n) => n.id === nodeId);
  if (!sourceNode) return nodes;

  const updatedSource = updater(sourceNode);
  const downstreamIds = new Set(findDownstreamNodeIds(nodes, edges, nodeId));
  const noticeTag = updatedSource.label || NODE_DEFINITIONS[updatedSource.category].shortTitle;

  return nodes.map((node) => {
    if (node.id === nodeId) {
      return {
        ...updatedSource,
        updatedAt: new Date().toISOString(),
        staleNotice: undefined,
      };
    }
    if (downstreamIds.has(node.id)) {
      const existing = node.staleNotice ?? [];
      const nextNotice = existing.includes(noticeTag) ? existing : [...existing, noticeTag];
      return {
        ...node,
        staleNotice: nextNotice,
      };
    }
    return node;
  });
}

/**
 * Determines default semantic connection kind between two node categories.
 */
export function inferConnectionKind(
  sourceCategory: NodeCategory,
  targetCategory: NodeCategory
): ConnectionKind {
  if (
    (sourceCategory === 'character' ||
      sourceCategory === 'environment' ||
      sourceCategory === 'visual_style') &&
    (targetCategory === 'scene' ||
      targetCategory === 'shot' ||
      targetCategory === 'image_prompt' ||
      targetCategory === 'video_prompt')
  ) {
    return 'reference';
  }
  if (targetCategory === 'blueprint') {
    return 'dependency';
  }
  return 'flow';
}

/**
 * Builds reusable master descriptions for Characters, Environments, and Visual Styles.
 */
export function buildCharacterMasterDescription(data: CharacterNodeData): string {
  const parts = [
    data.characterName ? `${data.characterName}` : '',
    data.age ? `${data.age}` : '',
    data.genderPresentation ? `${data.genderPresentation}` : '',
    data.physicalAppearance,
    data.facialFeatures ? `Facial features: ${data.facialFeatures}` : '',
    data.hairstyle ? `Hair: ${data.hairstyle}` : '',
    data.clothing ? `Wearing ${data.clothing}` : '',
    data.accessories ? `Accessories: ${data.accessories}` : '',
    data.bodyLanguage ? `Posture & bearing: ${data.bodyLanguage}` : '',
  ].filter((p) => p && p.trim().length > 0);
  return parts.join('. ') + (parts.length ? '.' : '');
}

export function buildCharacterTurnaroundViews(data: CharacterNodeData): {
  front: string;
  side: string;
  back: string;
  expressions: string;
  outfits: string;
} {
  const base = buildCharacterMasterDescription(data) || data.characterName || 'Character';
  return {
    front: `Front-facing portrait and full-body reference sheet of ${base} Neutral even studio key light, clear facial symmetry and outfit front details.`,
    side: `Side profile (90-degree) character sheet of ${base} Highlighting silhouette, nose/jawline profile, hairstyle depth, and layered garments.`,
    back: `Rear three-quarter and back view reference of ${base} Showing back of hairstyle, coat/garment drape, and accessories from behind.`,
    expressions: `Facial expression grid for ${data.characterName || 'character'}: ${data.expressionVariations || 'neutral, curious, determined, awe'}. Maintain identical facial identity across every expression.`,
    outfits: `Outfit reference sheet for ${data.characterName || 'character'}: ${data.outfitVariations || data.clothing || 'primary signature wardrobe'}. Consistent proportions and textures.`,
  };
}

export function buildEnvironmentMasterDescription(data: EnvironmentNodeData): string {
  const parts = [
    data.environmentName ? `${data.environmentName}` : '',
    data.location ? `(${data.location})` : '',
    data.settingType ? `${data.settingType}` : '',
    data.timeOfDay ? `${data.timeOfDay}` : '',
    data.weather ? `Weather: ${data.weather}` : '',
    data.architecture ? `Architecture: ${data.architecture}` : '',
    data.backgroundElements ? `Background: ${data.backgroundElements}` : '',
    data.environmentalDetails ? `Details: ${data.environmentalDetails}` : '',
    data.lighting ? `Lighting: ${data.lighting}` : '',
    data.colorPalette ? `Palette: ${data.colorPalette}` : '',
    data.atmosphere ? `Atmosphere: ${data.atmosphere}` : '',
  ].filter((p) => p && p.trim().length > 0);
  return parts.join('. ') + (parts.length ? '.' : '');
}

export function buildVisualStyleGuide(data: VisualStyleNodeData): string {
  const parts = [
    data.stylePreset === 'Custom style' && data.customStyleNotes
      ? data.customStyleNotes
      : `${data.stylePreset} aesthetic`,
    data.renderingAesthetic,
    data.colorGrading ? `Color grading: ${data.colorGrading}` : '',
    data.lightingStyle ? `Lighting: ${data.lightingStyle}` : '',
    data.lensCharacteristics ? `Lens: ${data.lensCharacteristics}` : '',
    data.filmTexture ? `Texture: ${data.filmTexture}` : '',
    data.contrast ? `Contrast: ${data.contrast}` : '',
    data.saturation ? `Saturation: ${data.saturation}` : '',
  ].filter((p) => p && p.trim().length > 0);
  return parts.join('. ') + (parts.length ? '.' : '');
}

export interface GuidedStepStatus {
  category: NodeCategory;
  stepNumber: string;
  title: string;
  completed: boolean;
  nodeCount: number;
}

export interface GuidedProgressSummary {
  steps: GuidedStepStatus[];
  completedCount: number;
  totalCount: number;
  percent: number;
  nextRecommended: NodeCategory | null;
  recommendationMessage: string;
}

export function computeGuidedProgress(nodes: WorkflowNode[]): GuidedProgressSummary {
  const steps: GuidedStepStatus[] = ORDERED_PRODUCTION_CATEGORIES.map((category) => {
    const matching = nodes.filter((n) => n.category === category);
    const def = NODE_DEFINITIONS[category];
    return {
      category,
      stepNumber: def.stepNumber,
      title: def.shortTitle,
      completed: matching.length > 0,
      nodeCount: matching.length,
    };
  });

  const completedCount = steps.filter((s) => s.completed).length;
  const totalCount = steps.length;
  const percent = Math.round((completedCount / totalCount) * 100);

  const firstIncomplete = steps.find((s) => !s.completed);
  const lastCompleted = [...steps].reverse().find((s) => s.completed);

  let recommendationMessage =
    'Your production workflow covers every stage! Review your Final Blueprint or export your prompts.';
  if (firstIncomplete) {
    const nextDef = NODE_DEFINITIONS[firstIncomplete.category];
    if (lastCompleted) {
      recommendationMessage = `You have set up ${lastCompleted.title}. The next recommended step is to add ${nextDef.title} — ${nextDef.beginnerGuide}`;
    } else {
      recommendationMessage = `Start by adding ${nextDef.title} — ${nextDef.beginnerGuide}`;
    }
  }

  return {
    steps,
    completedCount,
    totalCount,
    percent,
    nextRecommended: firstIncomplete ? firstIncomplete.category : null,
    recommendationMessage,
  };
}

export interface ConsistencyIssue {
  id: string;
  severity: 'warning' | 'info';
  title: string;
  detail: string;
  nodeId?: string;
}

export function runConsistencyAudit(project: VideoProject): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];
  const { nodes, edges } = project;

  const characters = nodes.filter((n) => n.category === 'character');
  const environments = nodes.filter((n) => n.category === 'environment');
  const visualStyles = nodes.filter((n) => n.category === 'visual_style');
  const scenes = nodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[];
  const shots = nodes.filter((n) => n.category === 'shot') as WorkflowNode<ShotNodeData>[];
  const videoPrompts = nodes.filter((n) => n.category === 'video_prompt');

  if (visualStyles.length === 0) {
    issues.push({
      id: 'missing-style',
      severity: 'warning',
      title: 'No Visual Style node defined',
      detail: 'Adding a Visual Style node ensures consistent lighting, color grading, and lens feel across every AI prompt.',
    });
  }

  if (scenes.length > 0 && shots.length === 0) {
    issues.push({
      id: 'scenes-without-shots',
      severity: 'warning',
      title: 'Scenes need individual Shot breakdowns',
      detail: 'External AI video tools produce far better results when each 3–6 second shot is planned separately.',
    });
  }

  for (const char of characters) {
    const cData = char.data as CharacterNodeData;
    const isConnected =
      edges.some((e) => e.source === char.id) ||
      scenes.some((s) => (s.data.linkedCharacterNodeIds || []).includes(char.id));
    if (!isConnected) {
      issues.push({
        id: `unlinked-char-${char.id}`,
        severity: 'info',
        title: `Character "${cData.characterName || char.label}" is not connected to any scene`,
        detail: 'Connect this Character node to your Scenes so its master description flows into prompts automatically.',
        nodeId: char.id,
      });
    }
    if (!cData.clothing?.trim() || !cData.facialFeatures?.trim()) {
      issues.push({
        id: `thin-char-${char.id}`,
        severity: 'warning',
        title: `Character "${cData.characterName || char.label}" needs more visual detail`,
        detail: 'Fill in Facial Features and Clothing so AI generators keep your character recognizable across clips.',
        nodeId: char.id,
      });
    }
  }

  for (const env of environments) {
    const eData = env.data as EnvironmentNodeData;
    const isConnected =
      edges.some((e) => e.source === env.id) ||
      scenes.some((s) => s.data.linkedEnvironmentNodeId === env.id);
    if (!isConnected) {
      issues.push({
        id: `unlinked-env-${env.id}`,
        severity: 'info',
        title: `Environment "${eData.environmentName || env.label}" is not linked to a scene`,
        detail: 'Connect this Environment to reuse lighting, architecture, and weather across scenes.',
        nodeId: env.id,
      });
    }
  }

  for (const shot of shots) {
    if (!shot.data.motionDescription?.trim()) {
      issues.push({
        id: `shot-motion-${shot.id}`,
        severity: 'info',
        title: `Shot ${shot.data.shotNumber} has no motion description`,
        detail: 'Describe what moves during this shot so external video generators avoid static or unpredictable motion.',
        nodeId: shot.id,
      });
    }
    if (shot.data.durationSec > 10) {
      issues.push({
        id: `shot-long-${shot.id}`,
        severity: 'warning',
        title: `Shot ${shot.data.shotNumber} is ${shot.data.durationSec}s long`,
        detail: 'Most AI video tools (Runway, Kling, Veo) perform best on 4–6 second clips. Consider splitting into two shots.',
        nodeId: shot.id,
      });
    }
  }

  if (shots.length > 0 && videoPrompts.length === 0) {
    issues.push({
      id: 'missing-video-prompts',
      severity: 'info',
      title: 'No Video Generation Prompt node connected',
      detail: 'Add a Video Generation Prompt node to format your shots for Runway, Kling, Veo, Sora, or Higgsfield.',
    });
  }

  const staleNodes = nodes.filter((n) => n.staleNotice && n.staleNotice.length > 0);
  if (staleNodes.length > 0) {
    issues.push({
      id: 'stale-nodes',
      severity: 'info',
      title: `${staleNodes.length} downstream node${staleNodes.length > 1 ? 's' : ''} have upstream updates`,
      detail: 'Review highlighted nodes to ensure their content aligns with recent upstream changes.',
      nodeId: staleNodes[0].id,
    });
  }

  return issues;
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return { past: [], present: initial, future: [] };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  maxLength = 40
): HistoryState<T> {
  const past = [...state.past, state.present].slice(-maxLength);
  return { past, present: next, future: [] };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}

export function assetCategoryForNode(category: NodeCategory): AssetCategory {
  switch (category) {
    case 'character':
      return 'Character Reference';
    case 'environment':
      return 'Environment Reference';
    case 'visual_style':
      return 'Style Reference';
    case 'shot':
    case 'scene':
      return 'Storyboard Frame';
    case 'idea':
    case 'story':
      return 'Moodboard';
    default:
      return 'Other Reference';
  }
}

/**
 * Resolves the primary reference image for a node, checking direct node upload first,
 * then Shot referenceAssetId, then any ProjectAsset attached to this node.
 */
export function resolveNodeImage(
  node: WorkflowNode,
  assets: ProjectAsset[]
): { url: string; name: string } | null {
  if (node.imageUrl) {
    return { url: node.imageUrl, name: node.imageName || node.label };
  }
  if (node.category === 'shot') {
    const shotData = node.data as ShotNodeData;
    if (shotData.referenceAssetId) {
      const linked = assets.find((a) => a.id === shotData.referenceAssetId);
      if (linked) return { url: linked.dataUrl, name: linked.name };
    }
  }
  const attached = assets.find((a) => a.attachedNodeIds.includes(node.id));
  if (attached) {
    return { url: attached.dataUrl, name: attached.name };
  }
  return null;
}

/**
 * Attaches an uploaded image directly to a node and syncs it with project.assets
 * (and ShotNodeData.referenceAssetId for Shot nodes so Storyboard reflects it immediately).
 */
export function attachImageToNodeInProject(
  project: VideoProject,
  nodeId: string,
  image: { dataUrl: string; name: string }
): VideoProject {
  const target = project.nodes.find((n) => n.id === nodeId);
  if (!target) return project;

  const assetId = `asset-node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newAsset: ProjectAsset = {
    id: assetId,
    name: image.name || `${target.label} Reference`,
    category: assetCategoryForNode(target.category),
    dataUrl: image.dataUrl,
    notes: `Uploaded directly on ${target.label}`,
    attachedNodeIds: [nodeId],
    createdAt: new Date().toISOString(),
  };

  // Detach previous single-node reference assets from this node so the new image is primary
  const updatedAssets = project.assets.map((a) =>
    a.attachedNodeIds.includes(nodeId)
      ? { ...a, attachedNodeIds: a.attachedNodeIds.filter((id) => id !== nodeId) }
      : a
  );

  const targetHadImage = Boolean(target.imageUrl);
  const needsVerticalRoom = !targetHadImage;

  // Check if any node directly below target in the same column would overlap once the image preview expands the card
  const directOverlapBelow =
    needsVerticalRoom &&
    project.nodes.some(
      (n) =>
        n.id !== nodeId &&
        Math.abs(n.position.x - target.position.x) < 250 &&
        n.position.y > target.position.y &&
        n.position.y - target.position.y < 330
    );

  const verticalShift = directOverlapBelow ? 165 : 0;

  const updatedNodes = project.nodes.map((n) => {
    if (n.id === nodeId) {
      const nextData =
        n.category === 'shot'
          ? { ...(n.data as ShotNodeData), referenceAssetId: assetId }
          : n.data;
      return {
        ...n,
        imageUrl: image.dataUrl,
        imageName: image.name || n.label,
        data: nextData,
        updatedAt: new Date().toISOString(),
      };
    }

    if (
      verticalShift > 0 &&
      Math.abs(n.position.x - target.position.x) < 250 &&
      n.position.y > target.position.y
    ) {
      return {
        ...n,
        position: {
          ...n.position,
          y: n.position.y + verticalShift,
        },
      };
    }

    return n;
  });

  return {
    ...project,
    nodes: updatedNodes,
    assets: [newAsset, ...updatedAssets],
  };
}

/**
 * Removes the image attached directly to a node (and detaches linked assets from that node).
 */
export function removeImageFromNodeInProject(
  project: VideoProject,
  nodeId: string
): VideoProject {
  const updatedNodes = project.nodes.map((n) => {
    if (n.id !== nodeId) return n;
    const nextData =
      n.category === 'shot'
        ? { ...(n.data as ShotNodeData), referenceAssetId: '' }
        : n.data;
    return {
      ...n,
      imageUrl: undefined,
      imageName: undefined,
      data: nextData,
      updatedAt: new Date().toISOString(),
    };
  });

  const updatedAssets = project.assets.map((a) =>
    a.attachedNodeIds.includes(nodeId)
      ? { ...a, attachedNodeIds: a.attachedNodeIds.filter((id) => id !== nodeId) }
      : a
  );

  return {
    ...project,
    nodes: updatedNodes,
    assets: updatedAssets,
  };
}

