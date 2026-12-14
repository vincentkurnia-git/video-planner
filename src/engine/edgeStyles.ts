import type { ConnectionKind, NodeCategory } from '../types/studio';

export type EdgeFunctionalRole =
  | 'sequence'
  | 'reference'
  | 'style'
  | 'atmosphere'
  | 'output'
  | 'note';

export type EdgePathStyle = 'smoothstep' | 'bezier' | 'straight';

export type EdgeEndpointType = 'arrow' | 'dot' | 'diamond' | 'ring' | 'bar' | 'none';

export interface EdgeVisualSpec {
  role: EdgeFunctionalRole;
  label: string;
  description: string;
  color: string;
  selectedColor: string;
  pathStyle: EdgePathStyle;
  strokeWidth: number;
  strokeDasharray?: string;
  strokeLinecap: 'round' | 'butt' | 'square';
  endpoint: EdgeEndpointType;
  sourceCap: 'none' | 'dot';
  opacity: number;
}

export const EDGE_ROLE_SPECS: Record<EdgeFunctionalRole, EdgeVisualSpec> = {
  sequence: {
    role: 'sequence',
    label: 'Flow',
    description: 'Sequential progression from one concept stage to the next',
    color: '#6366F1',
    selectedColor: '#A5B4FC',
    pathStyle: 'smoothstep',
    strokeWidth: 2.1,
    strokeLinecap: 'round',
    endpoint: 'arrow',
    sourceCap: 'none',
    opacity: 0.92,
  },
  reference: {
    role: 'reference',
    label: 'Reference',
    description: 'Links character, environment, or keyframe asset references',
    color: '#14B8A6',
    selectedColor: '#5EEAD4',
    pathStyle: 'bezier',
    strokeWidth: 1.9,
    strokeDasharray: '7 5',
    strokeLinecap: 'round',
    endpoint: 'dot',
    sourceCap: 'dot',
    opacity: 0.9,
  },
  style: {
    role: 'style',
    label: 'Style',
    description: 'Applies visual look, color grading, and lens aesthetic',
    color: '#F59E0B',
    selectedColor: '#FCD34D',
    pathStyle: 'bezier',
    strokeWidth: 1.9,
    strokeDasharray: '9 4 2 4',
    strokeLinecap: 'round',
    endpoint: 'diamond',
    sourceCap: 'none',
    opacity: 0.92,
  },
  atmosphere: {
    role: 'atmosphere',
    label: 'Audio / FX',
    description: 'Connects sound design, music, or transition timing',
    color: '#EC4899',
    selectedColor: '#F9A8D4',
    pathStyle: 'bezier',
    strokeWidth: 2,
    strokeDasharray: '2 5',
    strokeLinecap: 'round',
    endpoint: 'ring',
    sourceCap: 'none',
    opacity: 0.9,
  },
  output: {
    role: 'output',
    label: 'Output',
    description: 'Feeds finalized assets and prompts into the production blueprint',
    color: '#94A3B8',
    selectedColor: '#E2E8F0',
    pathStyle: 'smoothstep',
    strokeWidth: 1.75,
    strokeDasharray: '2 4',
    strokeLinecap: 'round',
    endpoint: 'bar',
    sourceCap: 'none',
    opacity: 0.85,
  },
  note: {
    role: 'note',
    label: 'Note',
    description: 'Annotation tether linking a note to a concept card',
    color: '#64748B',
    selectedColor: '#CBD5E1',
    pathStyle: 'straight',
    strokeWidth: 1.5,
    strokeDasharray: '4 4',
    strokeLinecap: 'round',
    endpoint: 'none',
    sourceCap: 'none',
    opacity: 0.78,
  },
};

export const CONNECTOR_LEGEND_ROLES: EdgeFunctionalRole[] = [
  'sequence',
  'reference',
  'style',
  'atmosphere',
  'output',
  'note',
];

/**
 * Classifies an edge into a functional connector role using source/target node
 * categories first, falling back gracefully to its stored ConnectionKind.
 */
export function resolveEdgeRole(
  kind: ConnectionKind,
  sourceCategory?: NodeCategory,
  targetCategory?: NodeCategory
): EdgeFunctionalRole {
  if (sourceCategory === 'note' || targetCategory === 'note') {
    return 'note';
  }

  if (targetCategory === 'blueprint' || kind === 'dependency') {
    return 'output';
  }

  if (sourceCategory === 'visual_style') {
    return 'style';
  }

  if (
    sourceCategory === 'audio' ||
    targetCategory === 'audio' ||
    sourceCategory === 'transition' ||
    targetCategory === 'transition'
  ) {
    return 'atmosphere';
  }

  if (
    kind === 'reference' ||
    sourceCategory === 'character' ||
    sourceCategory === 'environment' ||
    (sourceCategory === 'image_prompt' && targetCategory === 'video_prompt')
  ) {
    return 'reference';
  }

  return 'sequence';
}

export function resolveEdgeVisualSpec(
  kind: ConnectionKind,
  sourceCategory?: NodeCategory,
  targetCategory?: NodeCategory
): EdgeVisualSpec {
  const role = resolveEdgeRole(kind, sourceCategory, targetCategory);
  return EDGE_ROLE_SPECS[role];
}
