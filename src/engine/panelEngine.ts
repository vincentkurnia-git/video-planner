import type { CanvasPanel, WorkflowNode } from '../types/studio';

export const DEFAULT_PANEL_WIDTH = 620;
export const DEFAULT_PANEL_HEIGHT = 460;
export const PANEL_HEADER_HEIGHT = 52;
export const PANEL_GAP_X = 72;
export const PANEL_PADDING_X = 24;
export const PANEL_PADDING_BOTTOM = 28;
export const NODE_CARD_WIDTH = 264;
export const NODE_CARD_HEIGHT_PLAIN = 175;
export const NODE_CARD_HEIGHT_WITH_IMAGE = 325;

/**
 * Ensures panels are sorted by sequential order and indexed cleanly 1..N.
 */
export function normalizePanelOrder(panels: CanvasPanel[]): CanvasPanel[] {
  return [...panels]
    .sort((a, b) => a.order - b.order)
    .map((panel, index) => ({
      ...panel,
      order: index + 1,
    }));
}

/**
 * Formats a 1-based panel sequence number as two digits (01, 02, ...).
 */
export function formatPanelNumber(order: number): string {
  return String(Math.max(1, order)).padStart(2, '0');
}

/**
 * Creates a new sequential panel placed cleanly to the right of existing panels
 * so panels read left-to-right from beginning to end.
 */
export function createNextPanel(
  existingPanels: CanvasPanel[],
  options?: { title?: string; summary?: string; id?: string }
): CanvasPanel {
  const ordered = normalizePanelOrder(existingPanels);
  const nextOrder = ordered.length + 1;
  const lastPanel = ordered[ordered.length - 1];

  const x = lastPanel ? lastPanel.position.x + lastPanel.width + PANEL_GAP_X : 60;
  const y = lastPanel ? lastPanel.position.y : 60;

  return {
    id: options?.id ?? `panel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    order: nextOrder,
    title: options?.title?.trim() || `Panel ${formatPanelNumber(nextOrder)}`,
    summary: options?.summary ?? '',
    position: { x, y },
    width: DEFAULT_PANEL_WIDTH,
    height: DEFAULT_PANEL_HEIGHT,
  };
}

/**
 * Creates a starter 3-panel Beginning -> Middle -> Ending storyboard sequence
 * suitable for any video type (short film, ad, YouTube, animation, comic, tutorial).
 */
export function createStarterStoryboardPanels(): CanvasPanel[] {
  const stamp = Date.now();
  const defs = [
    { title: 'Beginning · Hook & Setup', summary: 'Introduce subject, mood, and opening visual' },
    { title: 'Middle · Core Beat', summary: 'Main action, story turn, or key showcase' },
    { title: 'Ending · Payoff & Close', summary: 'Climax, resolution, or final closing frame' },
  ];

  return defs.map((def, idx) => ({
    id: `panel-${stamp}-${idx + 1}`,
    order: idx + 1,
    title: def.title,
    summary: def.summary,
    position: {
      x: 60 + idx * (DEFAULT_PANEL_WIDTH + PANEL_GAP_X),
      y: 60,
    },
    width: DEFAULT_PANEL_WIDTH,
    height: DEFAULT_PANEL_HEIGHT,
  }));
}

/**
 * Finds the panel containing the given absolute canvas point (typically a node's center).
 */
export function findContainingPanel(
  panels: CanvasPanel[],
  point: { x: number; y: number }
): CanvasPanel | null {
  for (const panel of panels) {
    const withinX = point.x >= panel.position.x && point.x <= panel.position.x + panel.width;
    const withinY = point.y >= panel.position.y && point.y <= panel.position.y + panel.height;
    if (withinX && withinY) {
      return panel;
    }
  }
  return null;
}

/**
 * Estimates a node's rendered height for placement & panel auto-sizing.
 */
export function estimateNodeHeight(node: WorkflowNode): number {
  return node.imageUrl ? NODE_CARD_HEIGHT_WITH_IMAGE : NODE_CARD_HEIGHT_PLAIN;
}

/**
 * Computes a clean non-overlapping absolute position for a new node inside a panel
 * (2-column grid flow inside the panel body) and returns updated panel dimensions if expansion is needed.
 */
export function computeNextSlotInPanel(
  panel: CanvasPanel,
  existingMembers: WorkflowNode[]
): { position: { x: number; y: number }; updatedPanel: CanvasPanel } {
  const colCount = 2;
  const idx = existingMembers.length;
  const col = idx % colCount;
  const row = Math.floor(idx / colCount);

  const colGap = 24;
  const rowGap = 24;

  // Compute y offset based on tallest node in preceding rows
  let offsetY = PANEL_HEADER_HEIGHT + 20;
  for (let r = 0; r < row; r++) {
    const rowNodes = existingMembers.slice(r * colCount, r * colCount + colCount);
    const maxRowHeight = rowNodes.reduce(
      (max, n) => Math.max(max, estimateNodeHeight(n)),
      NODE_CARD_HEIGHT_PLAIN
    );
    offsetY += maxRowHeight + rowGap;
  }

  const x = panel.position.x + PANEL_PADDING_X + col * (NODE_CARD_WIDTH + colGap);
  const y = panel.position.y + offsetY;

  const neededWidth = Math.max(
    panel.width,
    PANEL_PADDING_X * 2 + colCount * NODE_CARD_WIDTH + colGap
  );
  const neededHeight = Math.max(
    panel.height,
    offsetY + NODE_CARD_HEIGHT_PLAIN + PANEL_PADDING_BOTTOM
  );

  return {
    position: { x, y },
    updatedPanel: {
      ...panel,
      width: neededWidth,
      height: neededHeight,
    },
  };
}

/**
 * Expands a panel's width/height if a member node extends past its right or bottom bounds.
 */
export function expandPanelToFitMembers(
  panel: CanvasPanel,
  members: WorkflowNode[]
): CanvasPanel {
  if (members.length === 0) return panel;
  let maxRight = panel.position.x + panel.width;
  let maxBottom = panel.position.y + panel.height;

  for (const node of members) {
    const right = node.position.x + NODE_CARD_WIDTH + PANEL_PADDING_X;
    const bottom = node.position.y + estimateNodeHeight(node) + PANEL_PADDING_BOTTOM;
    if (right > maxRight) maxRight = right;
    if (bottom > maxBottom) maxBottom = bottom;
  }

  return {
    ...panel,
    width: Math.max(panel.width, Math.ceil(maxRight - panel.position.x)),
    height: Math.max(panel.height, Math.ceil(maxBottom - panel.position.y)),
  };
}

/**
 * Wraps a set of selected node IDs into a new sequential panel sized around their bounding box.
 */
export function groupNodesIntoNewPanel(
  panels: CanvasPanel[],
  nodes: WorkflowNode[],
  nodeIds: string[],
  title?: string
): { panels: CanvasPanel[]; nodes: WorkflowNode[]; createdPanel: CanvasPanel | null } {
  const idSet = new Set(nodeIds);
  const selected = nodes.filter((n) => idSet.has(n.id));
  if (selected.length === 0) {
    return { panels, nodes, createdPanel: null };
  }

  const ordered = normalizePanelOrder(panels);
  const nextOrder = ordered.length + 1;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of selected) {
    minX = Math.min(minX, n.position.x);
    minY = Math.min(minY, n.position.y);
    maxX = Math.max(maxX, n.position.x + NODE_CARD_WIDTH);
    maxY = Math.max(maxY, n.position.y + estimateNodeHeight(n));
  }

  const panelX = Math.round(minX - PANEL_PADDING_X);
  const panelY = Math.round(minY - PANEL_HEADER_HEIGHT - 18);
  const width = Math.max(360, Math.round(maxX - minX + PANEL_PADDING_X * 2));
  const height = Math.max(300, Math.round(maxY - minY + PANEL_HEADER_HEIGHT + 18 + PANEL_PADDING_BOTTOM));

  const createdPanel: CanvasPanel = {
    id: `panel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    order: nextOrder,
    title: title?.trim() || `Panel ${formatPanelNumber(nextOrder)}`,
    summary: '',
    position: { x: panelX, y: panelY },
    width,
    height,
  };

  const nextNodes = nodes.map((n) =>
    idSet.has(n.id) ? { ...n, panelId: createdPanel.id } : n
  );

  return {
    panels: normalizePanelOrder([...ordered, createdPanel]),
    nodes: nextNodes,
    createdPanel,
  };
}

/**
 * Reorders a panel left (-1) or right (+1) in the beginning-to-end sequence AND
 * lays out all panels cleanly left-to-right while carrying their member nodes along.
 */
export function reorderPanelInSequence(
  panels: CanvasPanel[],
  nodes: WorkflowNode[],
  panelId: string,
  direction: -1 | 1
): { panels: CanvasPanel[]; nodes: WorkflowNode[] } {
  const ordered = normalizePanelOrder(panels);
  const idx = ordered.findIndex((p) => p.id === panelId);
  const swapIdx = idx + direction;
  if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) {
    return { panels: ordered, nodes };
  }

  const reordered = [...ordered];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(swapIdx, 0, moved);

  const renumbered = reordered.map((p, i) => ({ ...p, order: i + 1 }));
  return arrangePanelsHorizontally(renumbered, nodes);
}

/**
 * Aligns all panels in a crisp left-to-right storyboard strip from Panel 01 to Panel N,
 * shifting every member node by its panel's exact delta so internal node arrangement is preserved.
 */
export function arrangePanelsHorizontally(
  panels: CanvasPanel[],
  nodes: WorkflowNode[],
  startX = 60,
  startY = 60
): { panels: CanvasPanel[]; nodes: WorkflowNode[] } {
  const ordered = normalizePanelOrder(panels);
  if (ordered.length === 0) return { panels: [], nodes };

  const deltas = new Map<string, { dx: number; dy: number }>();
  let cursorX = startX;

  const nextPanels = ordered.map((panel) => {
    const dx = cursorX - panel.position.x;
    const dy = startY - panel.position.y;
    deltas.set(panel.id, { dx, dy });
    const positioned: CanvasPanel = {
      ...panel,
      position: { x: cursorX, y: startY },
    };
    cursorX += panel.width + PANEL_GAP_X;
    return positioned;
  });

  const nextNodes = nodes.map((node) => {
    if (!node.panelId) return node;
    const delta = deltas.get(node.panelId);
    if (!delta) return node;
    return {
      ...node,
      position: {
        x: node.position.x + delta.dx,
        y: node.position.y + delta.dy,
      },
    };
  });

  return { panels: nextPanels, nodes: nextNodes };
}

/**
 * Removes a panel while keeping all of its member nodes safely intact on the canvas (unassigned).
 */
export function deletePanelPreserveNodes(
  panels: CanvasPanel[],
  nodes: WorkflowNode[],
  panelId: string
): { panels: CanvasPanel[]; nodes: WorkflowNode[] } {
  const remaining = normalizePanelOrder(panels.filter((p) => p.id !== panelId));
  const updatedNodes = nodes.map((n) =>
    n.panelId === panelId ? { ...n, panelId: undefined } : n
  );
  return { panels: remaining, nodes: updatedNodes };
}

/**
 * Moves a node into a specific panel (or detaches it if targetPanelId is null/undefined),
 * placing it cleanly inside the target panel if it isn't already inside the panel's bounds.
 */
export function assignNodeToPanel(
  panels: CanvasPanel[],
  nodes: WorkflowNode[],
  nodeId: string,
  targetPanelId: string | undefined
): { panels: CanvasPanel[]; nodes: WorkflowNode[] } {
  const node = nodes.find((n) => n.id === nodeId);
  if (!node) return { panels, nodes };

  if (!targetPanelId) {
    return {
      panels,
      nodes: nodes.map((n) => (n.id === nodeId ? { ...n, panelId: undefined } : n)),
    };
  }

  const targetPanel = panels.find((p) => p.id === targetPanelId);
  if (!targetPanel) return { panels, nodes };

  // Check if node center is already inside target panel
  const center = {
    x: node.position.x + NODE_CARD_WIDTH / 2,
    y: node.position.y + estimateNodeHeight(node) / 2,
  };
  const alreadyInside =
    center.x >= targetPanel.position.x &&
    center.x <= targetPanel.position.x + targetPanel.width &&
    center.y >= targetPanel.position.y + PANEL_HEADER_HEIGHT &&
    center.y <= targetPanel.position.y + targetPanel.height;

  if (alreadyInside) {
    const nextNodes = nodes.map((n) =>
      n.id === nodeId ? { ...n, panelId: targetPanelId } : n
    );
    const members = nextNodes.filter((n) => n.panelId === targetPanelId);
    const expanded = expandPanelToFitMembers(targetPanel, members);
    return {
      panels: panels.map((p) => (p.id === targetPanelId ? expanded : p)),
      nodes: nextNodes,
    };
  }

  const existingMembers = nodes.filter(
    (n) => n.panelId === targetPanelId && n.id !== nodeId
  );
  const { position, updatedPanel } = computeNextSlotInPanel(targetPanel, existingMembers);

  const nextNodes = nodes.map((n) =>
    n.id === nodeId ? { ...n, panelId: targetPanelId, position } : n
  );

  return {
    panels: panels.map((p) => (p.id === targetPanelId ? updatedPanel : p)),
    nodes: nextNodes,
  };
}
