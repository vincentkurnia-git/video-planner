import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Columns3,
  Download,
  FolderKanban,
  HelpCircle,
  LayoutGrid,
  Plus,
  Settings,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CanvasPanel,
  ConnectionKind,
  IdeaNodeData,
  NodeCategory,
  ProjectAsset,
  SavedPromptOverride,
  SceneNodeData,
  ShotNodeData,
  StudioSettings,
  VideoProject,
  WorkflowEdge,
  WorkflowNode,
  WorkflowTemplate,
  WorkspaceView,
} from './types/studio';
import {
  createWorkflowNode,
  NODE_DEFINITIONS,
  ORDERED_PRODUCTION_CATEGORIES,
} from './engine/nodeRegistry';
import {
  attachImageToNodeInProject,
  createHistory,
  inferConnectionKind,
  pushHistory,
  redoHistory,
  removeImageFromNodeInProject,
  undoHistory,
  updateNodeWithDependencyNotice,
  type HistoryState,
} from './engine/workflowEngine';
import {
  arrangePanelsHorizontally,
  assignNodeToPanel,
  computeNextSlotInPanel,
  createNextPanel,
  createStarterStoryboardPanels,
  deletePanelPreserveNodes,
  expandPanelToFitMembers,
  groupNodesIntoNewPanel,
  normalizePanelOrder,
  reorderPanelInSequence,
} from './engine/panelEngine';
import { createSampleTravelerProject, getBuiltInTemplates } from './data/templates';
import {
  DEFAULT_STUDIO_SETTINGS,
  deleteCustomTemplate,
  deleteProjectById,
  loadAllProjects,
  loadCustomTemplates,
  loadLastActiveProjectId,
  loadStudioSettings,
  saveCustomTemplate,
  saveLastActiveProjectId,
  saveProject,
  saveStudioSettings,
} from './storage/studioDb';
import { readImageFileAsDataUrl } from './utils/imageUpload';
import { WorkflowCanvas } from './components/canvas/WorkflowCanvas';
import { NodeInspector } from './components/inspector/NodeInspector';
import { DashboardView } from './components/views/DashboardView';
import { TemplatesView } from './components/views/TemplatesView';
import { StoryboardView } from './components/views/StoryboardView';
import { LibrariesView } from './components/views/LibrariesView';
import { PromptStudioView } from './components/views/PromptStudioView';
import { BlueprintExportView } from './components/views/BlueprintExportView';
import { GuidanceView } from './components/views/GuidanceView';
import { SettingsView } from './components/views/SettingsView';
import { NewProjectModal, type NewProjectDraft } from './components/modals/NewProjectModal';

function cloneNodesAndEdges(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  idPrefix: string,
  panels?: CanvasPanel[]
): { nodes: WorkflowNode[]; edges: WorkflowEdge[]; panels: CanvasPanel[] } {
  const panelIdMap = new Map<string, string>();
  const clonedPanels: CanvasPanel[] = normalizePanelOrder(panels ?? []).map((p, idx) => {
    const newPanelId = `${idPrefix}-panel-${idx + 1}`;
    panelIdMap.set(p.id, newPanelId);
    return {
      ...p,
      id: newPanelId,
      position: { ...p.position },
    };
  });

  const idMap = new Map<string, string>();
  const clonedNodes: WorkflowNode[] = nodes.map((n, idx) => {
    const newId = `${idPrefix}-${n.category}-${idx + 1}`;
    idMap.set(n.id, newId);
    return {
      ...n,
      id: newId,
      position: { ...n.position },
      panelId: n.panelId ? panelIdMap.get(n.panelId) ?? n.panelId : undefined,
      data: JSON.parse(JSON.stringify(n.data)),
      staleNotice: undefined,
      updatedAt: new Date().toISOString(),
    };
  });

  for (const node of clonedNodes) {
    if (node.category === 'scene') {
      const sd = node.data as SceneNodeData;
      sd.linkedCharacterNodeIds = (sd.linkedCharacterNodeIds || []).map(
        (cid) => idMap.get(cid) ?? cid
      );
      if (sd.linkedEnvironmentNodeId) {
        sd.linkedEnvironmentNodeId =
          idMap.get(sd.linkedEnvironmentNodeId) ?? sd.linkedEnvironmentNodeId;
      }
    } else if (node.category === 'shot') {
      const shd = node.data as ShotNodeData;
      if (shd.parentSceneNodeId) {
        shd.parentSceneNodeId = idMap.get(shd.parentSceneNodeId) ?? shd.parentSceneNodeId;
      }
    }
  }

  const clonedEdges: WorkflowEdge[] = edges.map((e, idx) => ({
    ...e,
    id: `${idPrefix}-edge-${idx + 1}`,
    source: idMap.get(e.source) ?? e.source,
    target: idMap.get(e.target) ?? e.target,
  }));

  return { nodes: clonedNodes, edges: clonedEdges, panels: clonedPanels };
}

export default function App() {
  const builtInTemplates = useMemo(() => getBuiltInTemplates(), []);
  const initialSample = useMemo(() => createSampleTravelerProject(), []);

  const [projects, setProjects] = useState<VideoProject[]>([initialSample]);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialSample.id);
  const [customTemplates, setCustomTemplates] = useState<WorkflowTemplate[]>([]);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_STUDIO_SETTINGS);
  const [loadedFromDb, setLoadedFromDb] = useState(false);

  const [activeView, setActiveView] = useState<WorkspaceView>('canvas');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    name: string;
    nodeLabel: string;
  } | null>(null);
  const [promptAutoGenSignal, setPromptAutoGenSignal] = useState(0);

  const [history, setHistory] = useState<
    HistoryState<{ nodes: WorkflowNode[]; edges: WorkflowEdge[]; panels: CanvasPanel[] }>
  >(() =>
    createHistory({
      nodes: initialSample.nodes,
      edges: initialSample.edges,
      panels: initialSample.panels ?? [],
    })
  );

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const projectMenuRef = useRef<HTMLDivElement | null>(null);

  // Close project dropdown on outside click
  useEffect(() => {
    if (!projectMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (projectMenuRef.current && !projectMenuRef.current.contains(e.target as Node)) {
        setProjectMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [projectMenuOpen]);

  // Hydrate from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [dbProjects, dbTemplates, dbSettings, lastId] = await Promise.all([
        loadAllProjects(),
        loadCustomTemplates(),
        loadStudioSettings(),
        loadLastActiveProjectId(),
      ]);
      if (!mounted) return;
      setProjects(dbProjects);
      setCustomTemplates(dbTemplates);
      setSettings(dbSettings);

      const chosen =
        dbProjects.find((p) => p.id === lastId) ?? dbProjects[0] ?? createSampleTravelerProject();
      setActiveProjectId(chosen.id);
      setHistory(
        createHistory({
          nodes: chosen.nodes,
          edges: chosen.edges,
          panels: chosen.panels ?? [],
        })
      );
      setLoadedFromDb(true);
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const allTemplates = useMemo(
    () => [...builtInTemplates, ...customTemplates],
    [builtInTemplates, customTemplates]
  );

  const selectedNode = useMemo(
    () => activeProject.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeProject.nodes, selectedNodeId]
  );

  const schedulePersistProject = useCallback(
    (updated: VideoProject) => {
      if (!settings.autoSave) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          await saveProject(updated);
        } catch (err) {
          console.error('Failed to persist project:', err);
        }
      }, 240);
    },
    [settings.autoSave]
  );

  const commitProjectChange = useCallback(
    (updater: (prev: VideoProject) => VideoProject, recordHistory = true) => {
      setProjects((prevProjects) =>
        prevProjects.map((proj) => {
          if (proj.id !== activeProjectId) return proj;
          const next = { ...updater(proj), updatedAt: new Date().toISOString() };
          if (recordHistory) {
            setHistory((h) =>
              pushHistory(h, {
                nodes: next.nodes,
                edges: next.edges,
                panels: next.panels ?? [],
              })
            );
          }
          schedulePersistProject(next);
          return next;
        })
      );
    },
    [activeProjectId, schedulePersistProject]
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      if (!target) return;
      setActiveProjectId(target.id);
      setHistory(
        createHistory({
          nodes: target.nodes,
          edges: target.edges,
          panels: target.panels ?? [],
        })
      );
      setSelectedNodeId(null);
      setRightSidebarOpen(false);
      setActiveView('canvas');
      setProjectMenuOpen(false);
      saveLastActiveProjectId(target.id);
    },
    [projects]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const nextHist = undoHistory(prev);
      setProjects((curr) =>
        curr.map((p) => {
          if (p.id !== activeProjectId) return p;
          const restored = {
            ...p,
            nodes: nextHist.present.nodes,
            edges: nextHist.present.edges,
            panels: nextHist.present.panels,
            updatedAt: new Date().toISOString(),
          };
          schedulePersistProject(restored);
          return restored;
        })
      );
      return nextHist;
    });
  }, [activeProjectId, schedulePersistProject]);

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const nextHist = redoHistory(prev);
      setProjects((curr) =>
        curr.map((p) => {
          if (p.id !== activeProjectId) return p;
          const restored = {
            ...p,
            nodes: nextHist.present.nodes,
            edges: nextHist.present.edges,
            panels: nextHist.present.panels,
            updatedAt: new Date().toISOString(),
          };
          schedulePersistProject(restored);
          return restored;
        })
      );
      return nextHist;
    });
  }, [activeProjectId, schedulePersistProject]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && previewImage) {
        setPreviewImage(null);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, previewImage]);

  // Direct image upload onto any node
  const handleUploadNodeImage = useCallback(
    async (nodeId: string, file: File) => {
      setUploadError(null);
      try {
        const prepared = await readImageFileAsDataUrl(file);
        commitProjectChange((prev) => {
          const updated = attachImageToNodeInProject(prev, nodeId, prepared);
          const targetNode = updated.nodes.find((n) => n.id === nodeId);
          if (targetNode?.panelId && (updated.panels?.length ?? 0) > 0) {
            const members = updated.nodes.filter((n) => n.panelId === targetNode.panelId);
            return {
              ...updated,
              panels: updated.panels?.map((p) =>
                p.id === targetNode.panelId ? expandPanelToFitMembers(p, members) : p
              ),
            };
          }
          return updated;
        }, true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not upload image.';
        setUploadError(msg);
        setTimeout(() => setUploadError(null), 4000);
      }
    },
    [commitProjectChange]
  );

  const handleRemoveNodeImage = useCallback(
    (nodeId: string) => {
      commitProjectChange((prev) => removeImageFromNodeInProject(prev, nodeId), true);
    },
    [commitProjectChange]
  );

  // Node operations
  const handleAddNode = useCallback(
    (category: NodeCategory, connectFromSelected = false, targetPanelId?: string) => {
      const stageIdx = ORDERED_PRODUCTION_CATEGORIES.indexOf(category);
      const sameCatCount = activeProject.nodes.filter((n) => n.category === category).length;
      let x = stageIdx >= 0 ? 60 + stageIdx * 310 : 360 + sameCatCount * 40;
      let y = 70 + sameCatCount * 175;

      const panels = activeProject.panels ?? [];
      const targetPanel = targetPanelId ? panels.find((p) => p.id === targetPanelId) : undefined;
      let updatedPanelForAdd: CanvasPanel | undefined;

      if (targetPanel) {
        const existingMembers = activeProject.nodes.filter((n) => n.panelId === targetPanel.id);
        const slot = computeNextSlotInPanel(targetPanel, existingMembers);
        x = slot.position.x;
        y = slot.position.y;
        updatedPanelForAdd = slot.updatedPanel;
      }

      const labelPrefix = NODE_DEFINITIONS[category].shortTitle;
      const newNode = createWorkflowNode(category, { x, y }, {
        label: sameCatCount > 0 ? `${labelPrefix} ${sameCatCount + 1}` : NODE_DEFINITIONS[category].title,
        panelId: targetPanel?.id,
      });

      if (category === 'scene') {
        (newNode.data as SceneNodeData).sceneNumber = sameCatCount + 1;
        (newNode.data as SceneNodeData).sceneTitle = `Scene ${sameCatCount + 1}`;
      } else if (category === 'shot') {
        const scenes = activeProject.nodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[];
        const firstScene = scenes[scenes.length - 1];
        (newNode.data as ShotNodeData).shotNumber = `${firstScene?.data.sceneNumber ?? 1}.${sameCatCount + 1}`;
        if (firstScene) {
          (newNode.data as ShotNodeData).parentSceneNodeId = firstScene.id;
          (newNode.data as ShotNodeData).parentSceneLabel = `Scene ${firstScene.data.sceneNumber}: ${firstScene.data.sceneTitle}`;
        }
      }

      commitProjectChange((prev) => {
        let nextEdges = prev.edges;
        if (connectFromSelected && selectedNodeId) {
          const src = prev.nodes.find((n) => n.id === selectedNodeId);
          if (src && src.category !== 'blueprint' && src.category !== 'note' && category !== 'note' && category !== 'idea') {
            nextEdges = [
              ...prev.edges,
              {
                id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                source: src.id,
                target: newNode.id,
                kind: inferConnectionKind(src.category, category),
              },
            ];
          }
        }
        const nextPanels = updatedPanelForAdd
          ? (prev.panels ?? []).map((p) =>
              p.id === updatedPanelForAdd!.id ? updatedPanelForAdd! : p
            )
          : prev.panels;
        return {
          ...prev,
          nodes: [...prev.nodes, newNode],
          edges: nextEdges,
          panels: nextPanels,
        };
      });

      setSelectedNodeId(newNode.id);
      if (activeView === 'canvas') {
        setRightSidebarOpen(true);
      }
    },
    [activeProject.nodes, activeProject.panels, activeView, selectedNodeId, commitProjectChange]
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      const target = activeProject.nodes.find((n) => n.id === nodeId);
      if (!target) return;
      const copy: WorkflowNode = {
        ...target,
        id: `${target.category}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label: `${target.label} (Copy)`,
        position: { x: target.position.x + 48, y: target.position.y + 48 },
        data: JSON.parse(JSON.stringify(target.data)),
        updatedAt: new Date().toISOString(),
        staleNotice: undefined,
      };
      commitProjectChange((prev) => ({
        ...prev,
        nodes: [...prev.nodes, copy],
      }));
      setSelectedNodeId(copy.id);
    },
    [activeProject.nodes, commitProjectChange]
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      commitProjectChange((prev) => ({
        ...prev,
        nodes: prev.nodes.filter((n) => n.id !== nodeId),
        edges: prev.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      }));
      setSelectedNodeId((prev) => {
        if (prev === nodeId) {
          setRightSidebarOpen(false);
          return null;
        }
        return prev;
      });
    },
    [commitProjectChange]
  );

  const handleNodesPositionChange = useCallback(
    (updates: Array<{ id: string; position: { x: number; y: number } }>) => {
      const updateMap = new Map(updates.map((u) => [u.id, u.position]));
      commitProjectChange(
        (prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) =>
            updateMap.has(n.id) ? { ...n, position: updateMap.get(n.id)! } : n
          ),
        }),
        false
      );
    },
    [commitProjectChange]
  );

  // Sequential storyboard panel operations
  const handlePanelsPositionChange = useCallback(
    (updates: Array<{ id: string; position: { x: number; y: number } }>) => {
      const updateMap = new Map(updates.map((u) => [u.id, u.position]));
      commitProjectChange((prev) => {
        const currentPanels = prev.panels ?? [];
        const deltas = new Map<string, { dx: number; dy: number }>();

        const nextPanels = currentPanels.map((panel) => {
          const nextPos = updateMap.get(panel.id);
          if (!nextPos) return panel;
          deltas.set(panel.id, {
            dx: nextPos.x - panel.position.x,
            dy: nextPos.y - panel.position.y,
          });
          return { ...panel, position: nextPos };
        });

        const nextNodes = prev.nodes.map((n) => {
          if (!n.panelId) return n;
          const delta = deltas.get(n.panelId);
          if (!delta || (delta.dx === 0 && delta.dy === 0)) return n;
          return {
            ...n,
            position: {
              x: n.position.x + delta.dx,
              y: n.position.y + delta.dy,
            },
          };
        });

        return {
          ...prev,
          panels: nextPanels,
          nodes: nextNodes,
        };
      }, false);
    },
    [commitProjectChange]
  );

  const handleAddPanel = useCallback(() => {
    commitProjectChange((prev) => {
      const existing = prev.panels ?? [];
      const created = createNextPanel(existing);
      return {
        ...prev,
        panels: normalizePanelOrder([...existing, created]),
      };
    });
  }, [commitProjectChange]);

  const handleCreateStarterPanels = useCallback(() => {
    commitProjectChange((prev) => ({
      ...prev,
      panels: createStarterStoryboardPanels(),
    }));
  }, [commitProjectChange]);

  const handleGroupNodesIntoPanel = useCallback(
    (nodeIds: string[]) => {
      commitProjectChange((prev) => {
        const result = groupNodesIntoNewPanel(prev.panels ?? [], prev.nodes, nodeIds);
        return {
          ...prev,
          panels: result.panels,
          nodes: result.nodes,
        };
      });
    },
    [commitProjectChange]
  );

  const handleRenamePanel = useCallback(
    (panelId: string, title: string) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          panels: (prev.panels ?? []).map((p) =>
            p.id === panelId ? { ...p, title } : p
          ),
        }),
        false
      );
    },
    [commitProjectChange]
  );

  const handleUpdatePanelSummary = useCallback(
    (panelId: string, summary: string) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          panels: (prev.panels ?? []).map((p) =>
            p.id === panelId ? { ...p, summary } : p
          ),
        }),
        false
      );
    },
    [commitProjectChange]
  );

  const handleResizePanel = useCallback(
    (panelId: string, width: number, height: number) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          panels: (prev.panels ?? []).map((p) =>
            p.id === panelId
              ? { ...p, width: Math.max(340, width), height: Math.max(260, height) }
              : p
          ),
        }),
        false
      );
    },
    [commitProjectChange]
  );

  const handleMovePanelOrder = useCallback(
    (panelId: string, direction: -1 | 1) => {
      commitProjectChange((prev) => {
        const result = reorderPanelInSequence(
          prev.panels ?? [],
          prev.nodes,
          panelId,
          direction
        );
        return {
          ...prev,
          panels: result.panels,
          nodes: result.nodes,
        };
      });
    },
    [commitProjectChange]
  );

  const handleDeletePanel = useCallback(
    (panelId: string) => {
      commitProjectChange((prev) => {
        const result = deletePanelPreserveNodes(prev.panels ?? [], prev.nodes, panelId);
        return {
          ...prev,
          panels: result.panels,
          nodes: result.nodes,
        };
      });
    },
    [commitProjectChange]
  );

  const handleDropNodeOnPanel = useCallback(
    (nodeId: string, targetPanelId: string | undefined) => {
      commitProjectChange((prev) => {
        const nextNodes = prev.nodes.map((n) =>
          n.id === nodeId ? { ...n, panelId: targetPanelId } : n
        );
        let nextPanels = prev.panels ?? [];
        if (targetPanelId) {
          const targetPanel = nextPanels.find((p) => p.id === targetPanelId);
          if (targetPanel) {
            const members = nextNodes.filter((n) => n.panelId === targetPanelId);
            const expanded = expandPanelToFitMembers(targetPanel, members);
            nextPanels = nextPanels.map((p) =>
              p.id === targetPanelId ? expanded : p
            );
          }
        }
        return {
          ...prev,
          nodes: nextNodes,
          panels: nextPanels,
        };
      });
    },
    [commitProjectChange]
  );

  const handleAssignNodePanel = useCallback(
    (nodeId: string, targetPanelId: string | undefined) => {
      commitProjectChange((prev) => {
        const result = assignNodeToPanel(
          prev.panels ?? [],
          prev.nodes,
          nodeId,
          targetPanelId
        );
        return {
          ...prev,
          panels: result.panels,
          nodes: result.nodes,
        };
      });
    },
    [commitProjectChange]
  );

  const handleConnectEdge = useCallback(
    (source: string, target: string, kind: ConnectionKind) => {
      commitProjectChange((prev) => {
        const exists = prev.edges.some((e) => e.source === source && e.target === target);
        if (exists) return prev;
        return {
          ...prev,
          edges: [
            ...prev.edges,
            {
              id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              source,
              target,
              kind,
            },
          ],
        };
      });
    },
    [commitProjectChange]
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      commitProjectChange((prev) => ({
        ...prev,
        edges: prev.edges.filter((e) => e.id !== edgeId),
      }));
    },
    [commitProjectChange]
  );

  const handleUpdateNode = useCallback(
    (nodeId: string, updater: (node: WorkflowNode) => WorkflowNode) => {
      commitProjectChange((prev) => ({
        ...prev,
        nodes: updateNodeWithDependencyNotice(prev.nodes, prev.edges, nodeId, updater),
      }));
    },
    [commitProjectChange]
  );

  const handleDismissStale = useCallback(
    (nodeId: string) => {
      commitProjectChange(
        (prev) => ({
          ...prev,
          nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, staleNotice: undefined } : n)),
        }),
        false
      );
    },
    [commitProjectChange]
  );

  const handleAutoLayout = useCallback(() => {
    commitProjectChange((prev) => {
      if ((prev.panels?.length ?? 0) > 0) {
        const arranged = arrangePanelsHorizontally(prev.panels ?? [], prev.nodes);
        return {
          ...prev,
          panels: arranged.panels,
          nodes: arranged.nodes,
        };
      }

      const buckets = new Map<number, WorkflowNode[]>();
      for (const n of prev.nodes) {
        const col = ORDERED_PRODUCTION_CATEGORIES.indexOf(n.category);
        const colIdx = col >= 0 ? col : ORDERED_PRODUCTION_CATEGORIES.length;
        const arr = buckets.get(colIdx) ?? [];
        arr.push(n);
        buckets.set(colIdx, arr);
      }

      const posMap = new Map<string, { x: number; y: number }>();
      for (const [colIdx, siblings] of buckets.entries()) {
        let cursorY = 60;
        for (const s of siblings) {
          posMap.set(s.id, { x: 40 + colIdx * 310, y: cursorY });
          cursorY += s.imageUrl ? 360 : 210;
        }
      }

      const positioned = prev.nodes.map((n) => ({
        ...n,
        position: posMap.get(n.id) ?? n.position,
      }));

      return { ...prev, nodes: positioned };
    });
  }, [commitProjectChange]);

  const handleReorderShots = useCallback(
    (draggedId: string, targetId: string) => {
      commitProjectChange((prev) => {
        const shots = (prev.nodes.filter((n) => n.category === 'shot') as WorkflowNode<ShotNodeData>[]).sort(
          (a, b) => a.data.shotNumber.localeCompare(b.data.shotNumber, undefined, { numeric: true })
        );
        const fromIdx = shots.findIndex((s) => s.id === draggedId);
        const toIdx = shots.findIndex((s) => s.id === targetId);
        if (fromIdx < 0 || toIdx < 0) return prev;

        const reordered = [...shots];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved);

        const newNumbers = new Map<string, string>();
        reordered.forEach((shot, i) => {
          const prefix = shot.data.shotNumber.includes('.')
            ? shot.data.shotNumber.split('.')[0]
            : '1';
          newNumbers.set(shot.id, `${prefix}.${i + 1}`);
        });

        return {
          ...prev,
          nodes: prev.nodes.map((n) =>
            newNumbers.has(n.id)
              ? {
                  ...n,
                  data: {
                    ...(n.data as ShotNodeData),
                    shotNumber: newNumbers.get(n.id)!,
                  },
                }
              : n
          ),
        };
      });
    },
    [commitProjectChange]
  );

  const handleCreateProject = useCallback(
    async (draft: NewProjectDraft) => {
      const projectId = `proj-${Date.now()}`;
      const tpl =
        draft.templateId && draft.templateId !== 'blank'
          ? allTemplates.find((t) => t.id === draft.templateId)
          : undefined;

      let nodes: WorkflowNode[];
      let edges: WorkflowEdge[];
      let panels: CanvasPanel[];

      if (tpl) {
        const cloned = cloneNodesAndEdges(tpl.nodes, tpl.edges, projectId, tpl.panels);
        nodes = cloned.nodes;
        edges = cloned.edges;
        panels = cloned.panels;
        const ideaNode = nodes.find((n) => n.category === 'idea');
        if (ideaNode) {
          ideaNode.label = `Idea: ${draft.title}`;
          const idata = ideaNode.data as IdeaNodeData;
          idata.videoTitle = draft.title;
          if (draft.concept) idata.mainConcept = draft.concept;
          idata.targetAudience = draft.targetAudience;
        }
      } else {
        // Clean blank canvas: clears all nodes and starts completely fresh
        nodes = [];
        edges = [];
        panels = [];
      }

      const now = new Date().toISOString();
      const created: VideoProject = {
        id: projectId,
        title: draft.title,
        category: draft.category,
        concept: draft.concept,
        targetPlatform: draft.targetPlatform,
        targetAudience: draft.targetAudience,
        preferredVisualStyle: draft.preferredVisualStyle,
        estimatedDurationSec: draft.estimatedDurationSec,
        aspectRatio: draft.aspectRatio,
        language: draft.language,
        complexity: draft.complexity,
        templateId: tpl?.id,
        nodes,
        edges,
        panels,
        assets: [],
        savedPrompts: [],
        createdAt: now,
        updatedAt: now,
      };

      await saveProject(created);
      await saveLastActiveProjectId(created.id);
      setProjects((prev) => [created, ...prev]);
      setActiveProjectId(created.id);
      setHistory(
        createHistory({
          nodes: created.nodes,
          edges: created.edges,
          panels: created.panels ?? [],
        })
      );
      setSelectedNodeId(null);
      setRightSidebarOpen(false);
      setNewProjectModalOpen(false);
      setActiveView('canvas');
    },
    [allTemplates]
  );

  const handleQuickCreateFromTemplate = useCallback(
    async (tpl: WorkflowTemplate) => {
      await handleCreateProject({
        title: tpl.name,
        category: tpl.category,
        concept: tpl.description,
        targetPlatform: tpl.aspectRatio === '9:16' ? 'TikTok / Reels / Shorts' : 'YouTube / Web',
        targetAudience: 'General viewers',
        preferredVisualStyle: 'Cinematic',
        estimatedDurationSec: tpl.estimatedDurationSec,
        aspectRatio: tpl.aspectRatio,
        language: 'English',
        complexity: 'Beginner',
        templateId: tpl.id,
      });
    },
    [handleCreateProject]
  );

  const handleDuplicateProject = useCallback(
    async (projectId: string) => {
      const orig = projects.find((p) => p.id === projectId);
      if (!orig) return;
      const newId = `proj-${Date.now()}`;
      const cloned = cloneNodesAndEdges(orig.nodes, orig.edges, newId, orig.panels);
      const now = new Date().toISOString();
      const copy: VideoProject = {
        ...orig,
        id: newId,
        title: `${orig.title} (Copy)`,
        nodes: cloned.nodes,
        edges: cloned.edges,
        panels: cloned.panels,
        createdAt: now,
        updatedAt: now,
      };
      await saveProject(copy);
      setProjects((prev) => [copy, ...prev]);
    },
    [projects]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      if (projects.length <= 1) return;
      await deleteProjectById(projectId);
      const remaining = projects.filter((p) => p.id !== projectId);
      setProjects(remaining);
      if (activeProjectId === projectId && remaining[0]) {
        setActiveProjectId(remaining[0].id);
        setHistory(
          createHistory({
            nodes: remaining[0].nodes,
            edges: remaining[0].edges,
            panels: remaining[0].panels ?? [],
          })
        );
        setSelectedNodeId(null);
        saveLastActiveProjectId(remaining[0].id);
      }
    },
    [projects, activeProjectId]
  );

  const handleSaveCurrentAsTemplate = useCallback(
    async (name: string, description: string) => {
      const tpl: WorkflowTemplate = {
        id: `custom-tpl-${Date.now()}`,
        name,
        category: activeProject.category,
        aspectRatio: activeProject.aspectRatio,
        estimatedDurationSec: activeProject.estimatedDurationSec,
        description,
        beginnerTip: 'Custom workflow saved from your studio project.',
        isCustom: true,
        nodes: JSON.parse(JSON.stringify(activeProject.nodes)),
        edges: JSON.parse(JSON.stringify(activeProject.edges)),
        panels: JSON.parse(JSON.stringify(activeProject.panels ?? [])),
      };
      await saveCustomTemplate(tpl);
      setCustomTemplates((prev) => [...prev, tpl]);
    },
    [activeProject]
  );

  const handleDeleteCustomTemplate = useCallback(async (templateId: string) => {
    await deleteCustomTemplate(templateId);
    setCustomTemplates((prev) => prev.filter((t) => t.id !== templateId));
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<StudioSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveStudioSettings(next);
      return next;
    });
  }, []);

  const handleAddAsset = useCallback(
    (asset: ProjectAsset) => {
      commitProjectChange((prev) => ({
        ...prev,
        assets: [asset, ...prev.assets],
      }), false);
    },
    [commitProjectChange]
  );

  const handleUpdateAsset = useCallback(
    (assetId: string, partial: Partial<ProjectAsset>) => {
      commitProjectChange((prev) => ({
        ...prev,
        assets: prev.assets.map((a) => (a.id === assetId ? { ...a, ...partial } : a)),
      }), false);
    },
    [commitProjectChange]
  );

  const handleDeleteAsset = useCallback(
    (assetId: string) => {
      commitProjectChange((prev) => ({
        ...prev,
        assets: prev.assets.filter((a) => a.id !== assetId),
      }), false);
    },
    [commitProjectChange]
  );

  const handleSavePromptOverride = useCallback(
    (item: SavedPromptOverride) => {
      commitProjectChange((prev) => {
        const exists = prev.savedPrompts.some((p) => p.id === item.id);
        return {
          ...prev,
          savedPrompts: exists
            ? prev.savedPrompts.map((p) => (p.id === item.id ? item : p))
            : [...prev.savedPrompts, item],
        };
      }, false);
    },
    [commitProjectChange]
  );

  const handleSaveGeneratedPrompts = useCallback(
    (items: SavedPromptOverride[]) => {
      commitProjectChange((prev) => {
        // Replace previous AI-generated concept batch while preserving manual edits/custom prompts
        const retained = prev.savedPrompts.filter(
          (p) => !p.id.startsWith('ai-concept-prompt-')
        );
        return {
          ...prev,
          savedPrompts: [...items, ...retained],
        };
      }, false);
    },
    [commitProjectChange]
  );

  const handleGeneratePromptsFromCanvas = useCallback(() => {
    setRightSidebarOpen(false);
    setActiveView('prompts');
    setPromptAutoGenSignal((n) => n + 1);
  }, []);

  const jumpToCanvasNode = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setActiveView('canvas');
    setRightSidebarOpen(true);
  }, []);

  const primaryTabs: Array<{
    id: WorkspaceView;
    label: string;
    Icon: typeof LayoutGrid;
  }> = [
    { id: 'canvas', label: 'Canvas', Icon: LayoutGrid },
    { id: 'storyboard', label: 'Storyboard', Icon: Columns3 },
    { id: 'prompts', label: 'Prompts', Icon: Sparkles },
    { id: 'guide', label: 'Guide', Icon: HelpCircle },
  ];

  const isStoryboardFamily =
    activeView === 'storyboard' || activeView === 'scenes' || activeView === 'shots';

  return (
    <div
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0B0D11] text-[#E6EAF2]"
      data-loaded={loadedFromDb ? 'true' : 'false'}
    >
      {/* Clean Responsive Top Bar — 3 zones on tablet/desktop, 2 zones + bottom tabs on mobile */}
      <header className="no-print pt-safe flex h-12 md:h-14 shrink-0 items-center justify-between gap-2 sm:gap-4 md:gap-8 border-b border-white/[0.08] bg-[#10131A] px-3 sm:px-4 md:px-5">
        {/* Zone 1: Project Switcher Menu */}
        <div ref={projectMenuRef} className="relative flex items-center min-w-0 flex-1 md:flex-initial">
          <button
            type="button"
            data-testid="project-switcher-btn"
            onClick={() => setProjectMenuOpen((v) => !v)}
            aria-expanded={projectMenuOpen}
            aria-haspopup="menu"
            className="inline-flex min-w-0 max-w-full md:max-w-[260px] items-center gap-1.5 sm:gap-2 rounded-lg px-2 py-1.5 min-h-[38px] text-left hover:bg-white/[0.06] transition-colors whitespace-nowrap"
          >
            <span className="truncate font-display text-sm font-semibold tracking-tight text-slate-100">
              {activeProject.title}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          </button>

          {projectMenuOpen && (
            <div
              role="menu"
              aria-label="Project menu"
              className="absolute left-0 top-11 z-50 w-[min(272px,calc(100vw-24px))] rounded-xl border border-white/[0.1] bg-[#141821] p-1.5 shadow-2xl shadow-black/60"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProjectMenuOpen(false);
                  setNewProjectModalOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 md:py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-500/15 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New Video Concept
              </button>

              <div className="my-1.5 border-t border-white/[0.07]" />
              <div className="px-2.5 py-1 text-[11px] font-medium text-slate-500">
                Projects
              </div>
              <div className="max-h-48 overflow-y-auto space-y-0.5">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenProject(p.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 md:py-1.5 text-left text-xs transition-colors ${
                      p.id === activeProject.id
                        ? 'bg-white/[0.08] text-white'
                        : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <span className="truncate">{p.title}</span>
                    {p.id === activeProject.id && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>

              <div className="my-1.5 border-t border-white/[0.07]" />
              <div className="space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActiveView('projects');
                    setRightSidebarOpen(false);
                    setProjectMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 md:py-1.5 text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  Manage Projects
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActiveView('settings');
                    setRightSidebarOpen(false);
                    setProjectMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 md:py-1.5 text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  Settings
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Zone 2: 4 Clean Single-Line Nav Links (Tablet & Desktop) */}
        <nav aria-label="Main views" className="hidden md:flex items-center gap-6 overflow-x-auto no-scrollbar">
          {primaryTabs.map((tab) => {
            const active =
              tab.id === 'storyboard' ? isStoryboardFamily : activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`nav-tab-${tab.id}`}
                onClick={() => {
                  setActiveView(tab.id);
                  if (tab.id !== 'canvas') {
                    setRightSidebarOpen(false);
                  }
                }}
                className={`relative inline-flex items-center gap-1.5 py-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.id === 'guide' && (
                  <HelpCircle
                    className={`h-3.5 w-3.5 ${active ? 'text-[#818CF8]' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                )}
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#818CF8]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Export Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveView('blueprint');
              setRightSidebarOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3 sm:px-3.5 py-1.5 min-h-[34px] text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export
          </button>
        </div>
      </header>

      {/* Non-intrusive image upload error banner */}
      {uploadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 border-b border-red-500/30 bg-red-500/15 px-3 sm:px-5 py-2 text-xs text-red-200"
        >
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            aria-label="Dismiss error"
            className="text-red-200 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Content + Optional Slide-Over Right Drawer */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        <main className="flex-1 min-w-0 h-full overflow-hidden">
          {activeView === 'canvas' && (
            <WorkflowCanvas
              project={activeProject}
              settings={settings}
              selectedNodeId={selectedNodeId}
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onSelectNode={(id) => {
                setSelectedNodeId(id);
                setRightSidebarOpen(Boolean(id));
              }}
              onNodesPositionChange={handleNodesPositionChange}
              onPanelsPositionChange={handlePanelsPositionChange}
              onAddNode={handleAddNode}
              onDeleteNode={handleDeleteNode}
              onConnectEdge={handleConnectEdge}
              onDeleteEdge={handleDeleteEdge}
              onAutoLayout={handleAutoLayout}
              onUploadNodeImage={handleUploadNodeImage}
              onRemoveNodeImage={handleRemoveNodeImage}
              onPreviewImage={setPreviewImage}
              onGeneratePrompts={handleGeneratePromptsFromCanvas}
              onAddPanel={handleAddPanel}
              onCreateStarterPanels={handleCreateStarterPanels}
              onGroupNodesIntoPanel={handleGroupNodesIntoPanel}
              onRenamePanel={handleRenamePanel}
              onUpdatePanelSummary={handleUpdatePanelSummary}
              onResizePanel={handleResizePanel}
              onMovePanelOrder={handleMovePanelOrder}
              onDeletePanel={handleDeletePanel}
              onDropNodeOnPanel={handleDropNodeOnPanel}
            />
          )}

          {(activeView === 'dashboard' || activeView === 'projects') && (
            <DashboardView
              mode={activeView}
              projects={projects}
              activeProjectId={activeProject.id}
              templates={allTemplates}
              onOpenProject={handleOpenProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onStartNewProject={() => setNewProjectModalOpen(true)}
              onCreateFromTemplate={handleQuickCreateFromTemplate}
              onViewAllTemplates={() => setActiveView('templates')}
            />
          )}

          {activeView === 'templates' && (
            <TemplatesView
              templates={allTemplates}
              activeProject={activeProject}
              onUseTemplate={handleQuickCreateFromTemplate}
              onSaveCurrentAsTemplate={handleSaveCurrentAsTemplate}
              onDeleteCustomTemplate={handleDeleteCustomTemplate}
            />
          )}

          {isStoryboardFamily && (
            <StoryboardView
              subView={activeView as 'storyboard' | 'scenes' | 'shots'}
              project={activeProject}
              onSwitchSubView={(v) => setActiveView(v)}
              onUpdateNode={handleUpdateNode}
              onAddScene={() => handleAddNode('scene', false)}
              onAddShot={() => handleAddNode('shot', false)}
              onAddNodeInPanel={(panelId, cat) => handleAddNode(cat, false, panelId)}
              onAddPanel={handleAddPanel}
              onCreateStarterPanels={handleCreateStarterPanels}
              onRenamePanel={handleRenamePanel}
              onUpdatePanelSummary={handleUpdatePanelSummary}
              onMovePanelOrder={handleMovePanelOrder}
              onDeletePanel={handleDeletePanel}
              onAssignNodePanel={handleAssignNodePanel}
              onDuplicateNode={handleDuplicateNode}
              onDeleteNode={handleDeleteNode}
              onReorderShots={handleReorderShots}
              onInspectInCanvas={jumpToCanvasNode}
              onUploadNodeImage={handleUploadNodeImage}
            />
          )}

          {(activeView === 'assets' ||
            activeView === 'characters' ||
            activeView === 'environments') && (
            <LibrariesView
              section={activeView}
              project={activeProject}
              onAddAsset={handleAddAsset}
              onUpdateAsset={handleUpdateAsset}
              onDeleteAsset={handleDeleteAsset}
              onAddNodeOfType={(cat) => {
                handleAddNode(cat, false);
                setActiveView('canvas');
              }}
              onInspectNode={jumpToCanvasNode}
            />
          )}

          {activeView === 'prompts' && (
            <PromptStudioView
              project={activeProject}
              autoGenerateSignal={promptAutoGenSignal}
              onSavePromptOverride={handleSavePromptOverride}
              onSaveGeneratedPrompts={handleSaveGeneratedPrompts}
              onInspectNode={jumpToCanvasNode}
            />
          )}

          {activeView === 'blueprint' && (
            <BlueprintExportView project={activeProject} />
          )}

          {activeView === 'guide' && (
            <GuidanceView
              onNavigate={(view) => {
                setActiveView(view);
                setRightSidebarOpen(false);
              }}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              project={activeProject}
              settings={settings}
              onUpdateProjectMeta={(partial) =>
                commitProjectChange((prev) => ({ ...prev, ...partial }), false)
              }
              onUpdateSettings={handleUpdateSettings}
            />
          )}
        </main>

        {/* Responsive Inspector: Bottom Sheet on Mobile, Overlay Drawer on Tablet, Side Panel on Desktop */}
        {rightSidebarOpen && (
          <>
            <div
              onClick={() => setRightSidebarOpen(false)}
              aria-hidden="true"
              className="no-print fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] lg:hidden"
            />
            <aside
              aria-label="Node Details"
              data-testid="node-inspector-drawer"
              className="no-print fixed inset-x-0 bottom-0 z-40 flex max-h-[82dvh] flex-col rounded-t-2xl border-t border-white/[0.12] bg-[#12151C] shadow-2xl shadow-black/80 pb-safe md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[360px] md:max-w-[88vw] md:rounded-none md:border-l md:border-t-0 md:pb-0 lg:static lg:z-auto lg:h-full lg:w-[340px] lg:shrink-0 lg:shadow-none"
            >
              {/* Mobile Bottom Sheet Grab Indicator */}
              <div className="flex justify-center pt-2 pb-0.5 md:hidden" aria-hidden="true">
                <span className="h-1 w-10 rounded-full bg-white/[0.16]" />
              </div>

              <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                  Node Details
                </div>

                <button
                  type="button"
                  onClick={() => setRightSidebarOpen(false)}
                  aria-label="Close panel"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.07] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-hidden">
                <NodeInspector
                  project={activeProject}
                  node={selectedNode}
                  onUpdateNode={handleUpdateNode}
                  onDismissStale={handleDismissStale}
                  onDuplicateNode={handleDuplicateNode}
                  onDeleteNode={handleDeleteNode}
                  onUploadNodeImage={handleUploadNodeImage}
                  onRemoveNodeImage={handleRemoveNodeImage}
                  onPreviewImage={setPreviewImage}
                  onAssignNodePanel={handleAssignNodePanel}
                  onOpenExport={() => {
                    setActiveView('blueprint');
                    setRightSidebarOpen(false);
                  }}
                />
              </div>
            </aside>
          </>
        )}
      </div>

      {/* Mobile Thumb-Zone Bottom Navigation Bar (<768px only) */}
      <nav
        aria-label="Mobile navigation"
        data-testid="mobile-bottom-nav"
        className="no-print pb-safe grid grid-cols-4 shrink-0 border-t border-white/[0.08] bg-[#10131A]/95 backdrop-blur md:hidden"
      >
        {primaryTabs.map(({ id, label, Icon }) => {
          const active = id === 'storyboard' ? isStoryboardFamily : activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveView(id);
                if (id !== 'canvas') {
                  setRightSidebarOpen(false);
                }
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {active && (
                <span className="absolute inset-x-6 top-0 h-[2px] rounded-full bg-[#818CF8]" />
              )}
              <Icon
                className={`h-4 w-4 ${active ? 'text-[#818CF8]' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {newProjectModalOpen && (
        <NewProjectModal
          templates={allTemplates}
          onClose={() => setNewProjectModalOpen(false)}
          onCreate={handleCreateProject}
        />
      )}

      {/* Full-Size Node Image Preview Lightbox */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Image preview for ${previewImage.nodeLabel}`}
          data-testid="image-preview-lightbox"
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-[96vw] sm:w-auto sm:max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#12151C] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-slate-100">
                  {previewImage.nodeLabel}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {previewImage.name}
                </p>
              </div>
              <button
                type="button"
                data-testid="close-image-lightbox"
                onClick={() => setPreviewImage(null)}
                aria-label="Close image preview"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-[#0B0D11] p-2.5 sm:p-4">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                referrerPolicy="no-referrer"
                className="max-h-[76dvh] max-w-full sm:max-w-[84vw] rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
