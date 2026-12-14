import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type OnNodesChange,
  type OnEdgesChange,
  type OnNodeDrag,
} from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Columns3,
  LayoutGrid,
  Maximize2,
  Plus,
  Redo2,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type {
  ConnectionKind,
  NodeCategory,
  StudioSettings,
  VideoProject,
  WorkflowEdge,
} from '../../types/studio';
import { NODE_DEFINITIONS } from '../../engine/nodeRegistry';
import {
  inferConnectionKind,
  resolveNodeImage,
} from '../../engine/workflowEngine';
import {
  estimateNodeHeight,
  findContainingPanel,
  formatPanelNumber,
  NODE_CARD_WIDTH,
  normalizePanelOrder,
} from '../../engine/panelEngine';
import {
  CONNECTOR_LEGEND_ROLES,
  EDGE_ROLE_SPECS,
  resolveEdgeVisualSpec,
} from '../../engine/edgeStyles';
import { getCategoryIcon, StudioNodeCard, type StudioFlowNodeData } from './StudioNodeCard';
import { StudioPanelNode, type StudioFlowPanelData } from './StudioPanelNode';
import {
  ConnectorLegendSwatch,
  StudioWorkflowEdge,
  type StudioFlowEdgeData,
} from './StudioWorkflowEdge';

interface WorkflowCanvasProps {
  project: VideoProject;
  settings: StudioSettings;
  selectedNodeId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectNode: (id: string | null) => void;
  onNodesPositionChange: (updates: Array<{ id: string; position: { x: number; y: number } }>) => void;
  onPanelsPositionChange: (updates: Array<{ id: string; position: { x: number; y: number } }>) => void;
  onAddNode: (category: NodeCategory, connectFromSelected?: boolean, panelId?: string) => void;
  onDeleteNode: (id: string) => void;
  onConnectEdge: (source: string, target: string, kind: ConnectionKind) => void;
  onDeleteEdge: (edgeId: string) => void;
  onAutoLayout: () => void;
  onUploadNodeImage: (nodeId: string, file: File) => void;
  onRemoveNodeImage: (nodeId: string) => void;
  onPreviewImage: (img: { url: string; name: string; nodeLabel: string }) => void;
  onGeneratePrompts: () => void;
  // Sequential Panel actions
  onAddPanel: () => void;
  onCreateStarterPanels: () => void;
  onGroupNodesIntoPanel: (nodeIds: string[]) => void;
  onRenamePanel: (panelId: string, title: string) => void;
  onUpdatePanelSummary: (panelId: string, summary: string) => void;
  onResizePanel: (panelId: string, width: number, height: number) => void;
  onMovePanelOrder: (panelId: string, direction: -1 | 1) => void;
  onDeletePanel: (panelId: string) => void;
  onDropNodeOnPanel: (nodeId: string, panelId: string | undefined) => void;
}

const NODE_TYPES = {
  studioNode: StudioNodeCard,
  studioPanel: StudioPanelNode,
};

const EDGE_TYPES = {
  studioEdge: StudioWorkflowEdge,
};

/** Essential nodes for quick video concepting */
const CORE_CONCEPT_CATEGORIES: NodeCategory[] = [
  'idea',
  'character',
  'environment',
  'visual_style',
  'scene',
  'shot',
  'note',
];

/** Additional detailed production stages tucked under "More" */
const EXTRA_PRODUCTION_CATEGORIES: NodeCategory[] = [
  'story',
  'motion',
  'image_prompt',
  'video_prompt',
  'audio',
  'transition',
  'blueprint',
];

function WorkflowCanvasInner({
  project,
  settings,
  selectedNodeId,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSelectNode,
  onNodesPositionChange,
  onPanelsPositionChange,
  onAddNode,
  onDeleteNode,
  onConnectEdge,
  onDeleteEdge,
  onAutoLayout,
  onUploadNodeImage,
  onRemoveNodeImage,
  onPreviewImage,
  onGeneratePrompts,
  onAddPanel,
  onCreateStarterPanels,
  onGroupNodesIntoPanel,
  onRenamePanel,
  onUpdatePanelSummary,
  onResizePanel,
  onMovePanelOrder,
  onDeletePanel,
  onDropNodeOnPanel,
}: WorkflowCanvasProps) {
  const { fitView, setViewport, setCenter } = useReactFlow();
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [showMoreNodes, setShowMoreNodes] = useState(false);
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>(null);
  const [multiSelectedNodeIds, setMultiSelectedNodeIds] = useState<string[]>([]);
  const [dropTargetPanelId, setDropTargetPanelId] = useState<string | null>(null);

  const orderedPanels = useMemo(
    () => normalizePanelOrder(project.panels ?? []),
    [project.panels]
  );

  const panelMap = useMemo(
    () => new Map(orderedPanels.map((p) => [p.id, p])),
    [orderedPanels]
  );

  const memberCountByPanel = useMemo(() => {
    const counts = new Map<string, number>();
    for (const node of project.nodes) {
      if (node.panelId && panelMap.has(node.panelId)) {
        counts.set(node.panelId, (counts.get(node.panelId) ?? 0) + 1);
      }
    }
    return counts;
  }, [project.nodes, panelMap]);

  const totalCanvasItems = project.nodes.length + orderedPanels.length;

  // Set a crisp, readable initial viewport on project load or when first panels/nodes appear
  useEffect(() => {
    const timer = setTimeout(() => {
      const isCompact = typeof window !== 'undefined' && window.innerWidth < 768;
      if (totalCanvasItems === 0) {
        setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 150 });
      } else if (orderedPanels.length > 0 && orderedPanels.length <= 4) {
        fitView({ padding: isCompact ? 0.1 : 0.14, maxZoom: isCompact ? 0.72 : 0.9, duration: 220 });
      } else if (project.nodes.length <= 5 && orderedPanels.length === 0) {
        fitView({ padding: isCompact ? 0.16 : 0.25, maxZoom: isCompact ? 0.85 : 1, duration: 200 });
      } else if (isCompact) {
        fitView({ padding: 0.12, maxZoom: 0.68, duration: 220 });
      } else {
        setViewport({ x: 36, y: 36, zoom: 0.76 }, { duration: 200 });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [
    project.id,
    totalCanvasItems === 0,
    orderedPanels.length > 0,
    project.nodes.length <= 5,
    fitView,
    setViewport,
  ]);

  const handleAddNodeInPanel = useCallback(
    (panelId: string, category: NodeCategory) => {
      onAddNode(category, false, panelId);
    },
    [onAddNode]
  );

  // Panels MUST precede child nodes in React Flow's nodes array
  const rfNodes: Node[] = useMemo(() => {
    const panelNodes: Node[] = orderedPanels.map((panel) => ({
      id: panel.id,
      type: 'studioPanel',
      position: panel.position,
      selected: panel.id === selectedPanelId,
      zIndex: -10,
      style: {
        width: panel.width,
        height: panel.height,
      },
      data: {
        panel,
        totalPanels: orderedPanels.length,
        memberCount: memberCountByPanel.get(panel.id) ?? 0,
        isDropTarget: dropTargetPanelId === panel.id,
        onRenamePanel,
        onUpdateSummary: onUpdatePanelSummary,
        onResizePanel,
        onMovePanelOrder,
        onDeletePanel,
        onAddNodeInPanel: handleAddNodeInPanel,
      } satisfies StudioFlowPanelData,
    }));

    const conceptNodes: Node[] = project.nodes.map((wn) => {
      const parentPanel = wn.panelId ? panelMap.get(wn.panelId) : undefined;
      const position = parentPanel
        ? {
            x: wn.position.x - parentPanel.position.x,
            y: wn.position.y - parentPanel.position.y,
          }
        : wn.position;

      return {
        id: wn.id,
        type: 'studioNode',
        parentId: parentPanel?.id,
        position,
        zIndex: 10,
        selected: wn.id === selectedNodeId || multiSelectedNodeIds.includes(wn.id),
        data: {
          workflowNode: wn,
          resolvedImage: resolveNodeImage(wn, project.assets),
          onDelete: onDeleteNode,
          onInspect: onSelectNode,
          onUploadImage: onUploadNodeImage,
          onRemoveImage: onRemoveNodeImage,
          onPreviewImage,
        } satisfies StudioFlowNodeData,
      };
    });

    return [...panelNodes, ...conceptNodes];
  }, [
    orderedPanels,
    selectedPanelId,
    memberCountByPanel,
    dropTargetPanelId,
    onRenamePanel,
    onUpdatePanelSummary,
    onResizePanel,
    onMovePanelOrder,
    onDeletePanel,
    handleAddNodeInPanel,
    project.nodes,
    project.assets,
    panelMap,
    selectedNodeId,
    multiSelectedNodeIds,
    onDeleteNode,
    onSelectNode,
    onUploadNodeImage,
    onRemoveNodeImage,
    onPreviewImage,
  ]);

  const nodeCategoryMap = useMemo(
    () => new Map(project.nodes.map((n) => [n.id, n.category])),
    [project.nodes]
  );

  const rfEdges: Edge<StudioFlowEdgeData>[] = useMemo(
    () =>
      project.edges.map((we: WorkflowEdge) => {
        const sourceCategory = nodeCategoryMap.get(we.source);
        const targetCategory = nodeCategoryMap.get(we.target);
        const spec = resolveEdgeVisualSpec(we.kind, sourceCategory, targetCategory);
        return {
          id: we.id,
          source: we.source,
          target: we.target,
          type: 'studioEdge',
          zIndex: 5,
          data: {
            spec,
            labelText: settings.showEdgeLabels ? we.label : undefined,
          },
        };
      }),
    [project.edges, nodeCategoryMap, settings.showEdgeLabels]
  );

  const handleNodesChange: OnNodesChange<Node> = useCallback(
    (changes) => {
      const nodePosUpdates: Array<{ id: string; position: { x: number; y: number } }> = [];
      const panelPosUpdates: Array<{ id: string; position: { x: number; y: number } }> = [];
      const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));

      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          if (panelMap.has(change.id)) {
            panelPosUpdates.push({ id: change.id, position: change.position });
          } else {
            const wn = nodeMap.get(change.id);
            const parent = wn?.panelId ? panelMap.get(wn.panelId) : undefined;
            const absPos = parent
              ? {
                  x: parent.position.x + change.position.x,
                  y: parent.position.y + change.position.y,
                }
              : change.position;
            nodePosUpdates.push({ id: change.id, position: absPos });
          }
        } else if (change.type === 'select') {
          if (panelMap.has(change.id)) {
            if (change.selected) {
              setSelectedPanelId(change.id);
              onSelectNode(null);
            } else {
              setSelectedPanelId((prev) => (prev === change.id ? null : prev));
            }
          } else {
            if (change.selected) {
              setSelectedPanelId(null);
              onSelectNode(change.id);
              setMultiSelectedNodeIds((prev) =>
                prev.includes(change.id) ? prev : [...prev, change.id]
              );
            } else {
              setMultiSelectedNodeIds((prev) => prev.filter((id) => id !== change.id));
            }
          }
        } else if (change.type === 'remove') {
          if (panelMap.has(change.id)) {
            onDeletePanel(change.id);
          } else {
            onDeleteNode(change.id);
          }
        }
      }

      if (panelPosUpdates.length > 0) {
        onPanelsPositionChange(panelPosUpdates);
      }
      if (nodePosUpdates.length > 0) {
        onNodesPositionChange(nodePosUpdates);
      }
    },
    [
      project.nodes,
      panelMap,
      onPanelsPositionChange,
      onNodesPositionChange,
      onSelectNode,
      onDeletePanel,
      onDeleteNode,
    ]
  );

  const handleNodeDrag: OnNodeDrag<Node> = useCallback(
    (_event, draggedNode) => {
      if (draggedNode.type !== 'studioNode' || orderedPanels.length === 0) {
        if (dropTargetPanelId) setDropTargetPanelId(null);
        return;
      }
      const wn = project.nodes.find((n) => n.id === draggedNode.id);
      const parent = draggedNode.parentId ? panelMap.get(draggedNode.parentId) : undefined;
      const absX = parent ? parent.position.x + draggedNode.position.x : draggedNode.position.x;
      const absY = parent ? parent.position.y + draggedNode.position.y : draggedNode.position.y;
      const center = {
        x: absX + NODE_CARD_WIDTH / 2,
        y: absY + (wn ? estimateNodeHeight(wn) : 175) / 2,
      };
      const target = findContainingPanel(orderedPanels, center);
      setDropTargetPanelId(target?.id ?? null);
    },
    [orderedPanels, project.nodes, panelMap, dropTargetPanelId]
  );

  const handleNodeDragStop: OnNodeDrag<Node> = useCallback(
    (_event, draggedNode) => {
      setDropTargetPanelId(null);
      if (draggedNode.type !== 'studioNode' || orderedPanels.length === 0) return;

      const wn = project.nodes.find((n) => n.id === draggedNode.id);
      if (!wn) return;

      const parent = draggedNode.parentId ? panelMap.get(draggedNode.parentId) : undefined;
      const absX = parent ? parent.position.x + draggedNode.position.x : draggedNode.position.x;
      const absY = parent ? parent.position.y + draggedNode.position.y : draggedNode.position.y;
      const center = {
        x: absX + NODE_CARD_WIDTH / 2,
        y: absY + estimateNodeHeight(wn) / 2,
      };
      const target = findContainingPanel(orderedPanels, center);
      if ((target?.id ?? undefined) !== wn.panelId) {
        onDropNodeOnPanel(wn.id, target?.id);
      }
    },
    [orderedPanels, project.nodes, panelMap, onDropNodeOnPanel]
  );

  const handleEdgesChange: OnEdgesChange<Edge> = useCallback(
    (changes) => {
      for (const change of changes) {
        if (change.type === 'remove') {
          onDeleteEdge(change.id);
        }
      }
    },
    [onDeleteEdge]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return;
      }
      const sourceNode = project.nodes.find((n) => n.id === connection.source);
      const targetNode = project.nodes.find((n) => n.id === connection.target);
      if (!sourceNode || !targetNode) return;
      const kind: ConnectionKind = inferConnectionKind(sourceNode.category, targetNode.category);
      onConnectEdge(connection.source, connection.target, kind);
    },
    [project.nodes, onConnectEdge]
  );

  const handleFitView = () => {
    fitView({ padding: 0.16, maxZoom: 1, duration: 200 });
  };

  const handleFocusPanel = (panelId: string) => {
    const panel = panelMap.get(panelId);
    if (!panel) return;
    setSelectedPanelId(panelId);
    onSelectNode(null);
    setCenter(
      panel.position.x + panel.width / 2,
      panel.position.y + panel.height / 2,
      { zoom: 0.85, duration: 260 }
    );
  };

  const handlePickNode = (cat: NodeCategory) => {
    // If a panel is currently selected, add directly inside that panel; otherwise connect from selected node
    if (selectedPanelId && panelMap.has(selectedPanelId)) {
      onAddNode(cat, false, selectedPanelId);
    } else {
      const activeNode = selectedNodeId
        ? project.nodes.find((n) => n.id === selectedNodeId)
        : undefined;
      onAddNode(cat, true, activeNode?.panelId);
    }
    setAddMenuOpen(false);
  };

  const handleGroupSelected = () => {
    const ids =
      multiSelectedNodeIds.length >= 2
        ? multiSelectedNodeIds
        : selectedNodeId
          ? [selectedNodeId]
          : [];
    if (ids.length > 0) {
      onGroupNodesIntoPanel(ids);
      setMultiSelectedNodeIds([]);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0B0D11]">
      {/* Full-viewport Interactive Concept Canvas */}
      <div className="relative flex-1 min-h-0" data-testid="workflow-canvas-surface">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onNodeDrag={handleNodeDrag}
          onNodeDragStop={handleNodeDragStop}
          onConnect={handleConnect}
          onPaneClick={() => {
            onSelectNode(null);
            setSelectedPanelId(null);
            setMultiSelectedNodeIds([]);
            setAddMenuOpen(false);
          }}
          snapToGrid={settings.snapToGrid}
          snapGrid={[16, 16]}
          deleteKeyCode={['Backspace', 'Delete']}
          multiSelectionKeyCode="Shift"
          minZoom={0.2}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1.1}
            color="#242936"
          />
          {settings.showMiniMap && (
            <MiniMap
              className="!hidden md:!block"
              nodeColor={(n) => {
                if (n.type === 'studioPanel') return '#31384A';
                const wn = (n.data as unknown as StudioFlowNodeData)?.workflowNode;
                return wn ? NODE_DEFINITIONS[wn.category].accentHex : '#64748B';
              }}
              maskColor="rgba(11, 13, 17, 0.72)"
              pannable
              zoomable
            />
          )}
        </ReactFlow>

        {/* Compact Sequential Panel Navigator Strip (only shown when panels exist) */}
        {orderedPanels.length > 0 && (
          <nav
            aria-label="Storyboard panel sequence"
            data-testid="panel-sequence-bar"
            className="no-scrollbar absolute left-2.5 right-2.5 sm:left-4 sm:right-auto top-2.5 sm:top-3 z-10 flex sm:max-w-[calc(100%-32px)] lg:max-w-[calc(100%-260px)] items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.09] bg-[#141821]/92 px-2 sm:px-2.5 py-1.5 shadow-lg shadow-black/40 backdrop-blur"
          >
            <span className="hidden sm:inline shrink-0 pr-1 text-[11px] font-medium text-slate-500">
              Panels
            </span>
            {orderedPanels.map((panel, index) => {
              const active = selectedPanelId === panel.id;
              return (
                <div key={panel.id} className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleFocusPanel(panel.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white/[0.1] text-white'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-[#818CF8] tabular-nums">
                      {formatPanelNumber(panel.order)}
                    </span>
                    <span className="max-w-[92px] sm:max-w-[130px] truncate">{panel.title}</span>
                  </button>
                  {index < orderedPanels.length - 1 && (
                    <ChevronRight className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={onAddPanel}
              aria-label="Add next panel"
              title="Add next sequential panel"
              className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </nav>
        )}

        {/* Clean Empty-Canvas Starter State */}
        {project.nodes.length === 0 && orderedPanels.length === 0 && (
          <div
            data-testid="empty-canvas-state"
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 sm:p-6 pb-20 sm:pb-24"
          >
            <div className="pointer-events-auto flex w-full max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#12151C]/90 px-5 py-5 sm:px-7 sm:py-6 text-center shadow-2xl backdrop-blur">
              <p className="font-display text-sm font-semibold text-slate-100">
                Clean canvas ready
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Start with a single idea node or lay out sequential storyboard panels from beginning to end.
              </p>
              <div className="mt-4 flex w-full flex-col sm:w-auto sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  data-testid="empty-canvas-add-idea"
                  onClick={() => onAddNode('idea', false)}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Idea Node
                </button>
                <button
                  type="button"
                  data-testid="empty-canvas-add-panels"
                  onClick={onCreateStarterPanels}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#181C26] px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-200 hover:border-white/[0.22] hover:text-white transition-colors whitespace-nowrap"
                >
                  <Columns3 className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                  Start with 3 Panels
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Single Minimal Responsive Bottom Dock */}
        <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 z-10 flex max-w-[calc(100%-16px)] sm:max-w-[calc(100%-32px)] -translate-x-1/2 flex-col items-center gap-2">
          {/* Compact Add Node Popover */}
          {addMenuOpen && (
            <div
              role="menu"
              aria-label="Add concept node"
              className="w-[min(256px,calc(100vw-24px))] max-h-[55dvh] overflow-y-auto rounded-xl border border-white/[0.1] bg-[#141821]/95 p-2 shadow-2xl shadow-black/60 backdrop-blur"
            >
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                Concept Nodes
              </div>
              <div className="space-y-0.5">
                {CORE_CONCEPT_CATEGORIES.map((cat) => {
                  const def = NODE_DEFINITIONS[cat];
                  const Icon = getCategoryIcon(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="menuitem"
                      onClick={() => handlePickNode(cat)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/[0.08] hover:text-white transition-colors"
                    >
                      <Icon
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: def.accentHex }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{def.shortTitle}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-1.5 border-t border-white/[0.07] pt-1.5">
                <button
                  type="button"
                  onClick={() => setShowMoreNodes((v) => !v)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-400 hover:bg-white/[0.05] hover:text-slate-200 transition-colors"
                >
                  <span>More production stages</span>
                  {showMoreNodes ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {showMoreNodes && (
                  <div className="mt-1 space-y-0.5">
                    {EXTRA_PRODUCTION_CATEGORIES.map((cat) => {
                      const def = NODE_DEFINITIONS[cat];
                      const Icon = getCategoryIcon(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="menuitem"
                          onClick={() => handlePickNode(cat)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors"
                        >
                          <Icon
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: def.accentHex }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{def.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Compact Responsive Dock Bar */}
          <div
            data-testid="canvas-bottom-dock"
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.1] bg-[#141821]/95 px-1.5 py-1.5 sm:px-2 shadow-xl shadow-black/40 backdrop-blur"
          >
            <button
              type="button"
              onClick={() => setAddMenuOpen((v) => !v)}
              aria-expanded={addMenuOpen}
              aria-label="Add Node"
              className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-lg bg-[#6366F1] px-2.5 sm:px-3 py-1.5 min-h-[34px] text-xs font-medium text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                <span className="hidden sm:inline">Add </span>Node
              </span>
            </button>

            <button
              type="button"
              data-testid="canvas-add-panel-btn"
              onClick={multiSelectedNodeIds.length >= 2 ? handleGroupSelected : onAddPanel}
              aria-label={
                multiSelectedNodeIds.length >= 2
                  ? `Group (${multiSelectedNodeIds.length})`
                  : 'Add Panel'
              }
              title={
                multiSelectedNodeIds.length >= 2
                  ? 'Group selected nodes into a sequential panel'
                  : 'Add a sequential storyboard panel'
              }
              className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-lg border border-white/[0.1] bg-[#1A1F2B] px-2.5 sm:px-3 py-1.5 min-h-[34px] text-xs font-medium text-slate-200 hover:border-white/[0.2] hover:text-white transition-colors whitespace-nowrap"
            >
              <Columns3 className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
              {multiSelectedNodeIds.length >= 2 ? (
                <span>Group ({multiSelectedNodeIds.length})</span>
              ) : (
                <span>
                  <span className="hidden sm:inline">Add </span>Panel
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="canvas-generate-prompts-btn"
              onClick={onGeneratePrompts}
              aria-label="Generate Prompts"
              title="Generate AI prompts from your video concept"
              className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-lg border border-indigo-400/25 bg-indigo-500/15 px-2.5 sm:px-3 py-1.5 min-h-[34px] text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 hover:text-white transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
              <span>
                <span className="hidden md:inline">Generate </span>Prompts
              </span>
            </button>

            <div className="mx-0.5 sm:mx-1 h-4 w-px shrink-0 bg-white/[0.08]" />

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 transition-colors"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 transition-colors"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 sm:mx-1 h-4 w-px shrink-0 bg-white/[0.08]" />

            <button
              type="button"
              onClick={handleFitView}
              aria-label="Fit screen"
              title="Fit to screen"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onAutoLayout}
              aria-label="Arrange layout"
              title={orderedPanels.length > 0 ? 'Align panels in sequence' : 'Arrange nodes'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Subtle Desktop Connector Key (top-right, clear of dock & inspector) */}
        {project.edges.length > 0 && (
          <aside
            aria-label="Connector styles"
            data-testid="connector-legend"
            className="pointer-events-none hidden md:grid absolute top-3 right-4 z-10 grid-cols-2 gap-x-3.5 gap-y-1 rounded-xl border border-white/[0.08] bg-[#12151C]/88 px-3 py-2 shadow-lg shadow-black/30 backdrop-blur"
          >
            {CONNECTOR_LEGEND_ROLES.map((role) => {
              const spec = EDGE_ROLE_SPECS[role];
              return (
                <div key={role} className="flex items-center gap-1.5">
                  <ConnectorLegendSwatch spec={spec} />
                  <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap">
                    {spec.label}
                  </span>
                </div>
              );
            })}
          </aside>
        )}
      </div>
    </div>
  );
}

export function WorkflowCanvas(props: WorkflowCanvasProps) {
  return (
    <ReactFlowProvider>
      <WorkflowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
