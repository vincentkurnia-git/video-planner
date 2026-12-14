import { useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  Copy,
  Edit3,
  Film,
  GripVertical,
  ImagePlus,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AudioNodeData,
  BlueprintNodeData,
  CharacterNodeData,
  EnvironmentNodeData,
  IdeaNodeData,
  ImagePromptNodeData,
  MotionNodeData,
  NodeCategory,
  NoteNodeData,
  SceneNodeData,
  ShotNodeData,
  StoryNodeData,
  TransitionNodeData,
  VideoProject,
  VideoPromptNodeData,
  VisualStyleNodeData,
  WorkflowNode,
} from '../../types/studio';
import { NODE_DEFINITIONS } from '../../engine/nodeRegistry';
import { resolveNodeImage } from '../../engine/workflowEngine';
import { formatPanelNumber, normalizePanelOrder } from '../../engine/panelEngine';

interface StoryboardViewProps {
  subView: 'storyboard' | 'scenes' | 'shots';
  project: VideoProject;
  onSwitchSubView: (view: 'storyboard' | 'scenes' | 'shots' | 'canvas') => void;
  onUpdateNode: (nodeId: string, updater: (node: WorkflowNode) => WorkflowNode) => void;
  onAddScene: () => void;
  onAddShot: (parentSceneId?: string) => void;
  onAddNodeInPanel: (panelId: string, category: NodeCategory) => void;
  onAddPanel: () => void;
  onCreateStarterPanels: () => void;
  onRenamePanel: (panelId: string, title: string) => void;
  onUpdatePanelSummary: (panelId: string, summary: string) => void;
  onMovePanelOrder: (panelId: string, direction: -1 | 1) => void;
  onDeletePanel: (panelId: string) => void;
  onAssignNodePanel: (nodeId: string, panelId: string | undefined) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onReorderShots: (draggedId: string, targetId: string) => void;
  onInspectInCanvas: (nodeId: string) => void;
  onUploadNodeImage: (nodeId: string, file: File) => void;
}

const STORYBOARD_NODE_CATEGORIES: NodeCategory[] = [
  'idea',
  'character',
  'environment',
  'visual_style',
  'scene',
  'shot',
  'audio',
  'note',
];

function getNodePrimaryText(node: WorkflowNode): { value: string; placeholder: string } {
  switch (node.category) {
    case 'idea':
      return {
        value: (node.data as IdeaNodeData).mainConcept,
        placeholder: 'Core video concept...',
      };
    case 'story':
      return {
        value: (node.data as StoryNodeData).logline,
        placeholder: 'Story logline or beat...',
      };
    case 'character':
      return {
        value:
          (node.data as CharacterNodeData).clothing ||
          (node.data as CharacterNodeData).physicalAppearance,
        placeholder: 'Character appearance & outfit...',
      };
    case 'environment':
      return {
        value: (node.data as EnvironmentNodeData).lighting,
        placeholder: 'Environment mood & lighting...',
      };
    case 'visual_style':
      return {
        value: (node.data as VisualStyleNodeData).colorGrading,
        placeholder: 'Visual style & color palette...',
      };
    case 'scene':
      return {
        value: (node.data as SceneNodeData).sceneDescription,
        placeholder: 'What happens in this scene...',
      };
    case 'shot':
      return {
        value: (node.data as ShotNodeData).shotDescription,
        placeholder: 'Framing, subject & shot action...',
      };
    case 'motion':
      return {
        value: (node.data as MotionNodeData).mainSubjectAction,
        placeholder: 'Main motion & timing...',
      };
    case 'image_prompt':
      return {
        value: (node.data as ImagePromptNodeData).customPromptOverride,
        placeholder: 'Image prompt notes...',
      };
    case 'video_prompt':
      return {
        value: (node.data as VideoPromptNodeData).customPromptOverride,
        placeholder: 'Video prompt notes...',
      };
    case 'audio':
      return {
        value: (node.data as AudioNodeData).voiceOver || (node.data as AudioNodeData).backgroundMusic,
        placeholder: 'Voice-over, SFX, or music...',
      };
    case 'transition':
      return {
        value: (node.data as TransitionNodeData).visualEffectDescription,
        placeholder: 'Transition note...',
      };
    case 'blueprint':
      return {
        value: (node.data as BlueprintNodeData).productionNotes,
        placeholder: 'Production notes...',
      };
    case 'note':
    default:
      return {
        value: (node.data as NoteNodeData).body,
        placeholder: 'Note details...',
      };
  }
}

function updateNodePrimaryText(node: WorkflowNode, nextText: string): WorkflowNode {
  switch (node.category) {
    case 'idea':
      return { ...node, data: { ...(node.data as IdeaNodeData), mainConcept: nextText } };
    case 'story':
      return { ...node, data: { ...(node.data as StoryNodeData), logline: nextText } };
    case 'character':
      return { ...node, data: { ...(node.data as CharacterNodeData), clothing: nextText } };
    case 'environment':
      return { ...node, data: { ...(node.data as EnvironmentNodeData), lighting: nextText } };
    case 'visual_style':
      return { ...node, data: { ...(node.data as VisualStyleNodeData), colorGrading: nextText } };
    case 'scene':
      return { ...node, data: { ...(node.data as SceneNodeData), sceneDescription: nextText } };
    case 'shot':
      return { ...node, data: { ...(node.data as ShotNodeData), shotDescription: nextText } };
    case 'motion':
      return { ...node, data: { ...(node.data as MotionNodeData), mainSubjectAction: nextText } };
    case 'image_prompt':
      return {
        ...node,
        data: { ...(node.data as ImagePromptNodeData), customPromptOverride: nextText },
      };
    case 'video_prompt':
      return {
        ...node,
        data: { ...(node.data as VideoPromptNodeData), customPromptOverride: nextText },
      };
    case 'audio':
      return { ...node, data: { ...(node.data as AudioNodeData), voiceOver: nextText } };
    case 'transition':
      return {
        ...node,
        data: { ...(node.data as TransitionNodeData), visualEffectDescription: nextText },
      };
    case 'blueprint':
      return {
        ...node,
        data: { ...(node.data as BlueprintNodeData), productionNotes: nextText },
      };
    case 'note':
    default:
      return { ...node, data: { ...(node.data as NoteNodeData), body: nextText } };
  }
}

export function StoryboardView({
  subView,
  project,
  onSwitchSubView,
  onUpdateNode,
  onAddScene,
  onAddShot,
  onAddNodeInPanel,
  onAddPanel,
  onCreateStarterPanels,
  onRenamePanel,
  onUpdatePanelSummary,
  onMovePanelOrder,
  onDeletePanel,
  onAssignNodePanel,
  onDuplicateNode,
  onDeleteNode,
  onReorderShots,
  onInspectInCanvas,
  onUploadNodeImage,
}: StoryboardViewProps) {
  const [draggedShotId, setDraggedShotId] = useState<string | null>(null);
  const [editingShotId, setEditingShotId] = useState<string | null>(null);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [addMenuPanelId, setAddMenuPanelId] = useState<string | null>(null);

  const scenes = useMemo(
    () =>
      (project.nodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[]).sort(
        (a, b) => a.data.sceneNumber - b.data.sceneNumber
      ),
    [project.nodes]
  );

  const shots = useMemo(
    () =>
      (project.nodes.filter((n) => n.category === 'shot') as WorkflowNode<ShotNodeData>[]).sort(
        (a, b) => a.data.shotNumber.localeCompare(b.data.shotNumber, undefined, { numeric: true })
      ),
    [project.nodes]
  );

  const orderedPanels = useMemo(
    () => normalizePanelOrder(project.panels ?? []),
    [project.panels]
  );

  const panelIdSet = useMemo(() => new Set(orderedPanels.map((p) => p.id)), [orderedPanels]);

  const unassignedNodes = useMemo(
    () => project.nodes.filter((n) => !n.panelId || !panelIdSet.has(n.panelId)),
    [project.nodes, panelIdSet]
  );

  const totalShotSeconds = shots.reduce((sum, s) => sum + (s.data.durationSec || 0), 0);

  return (
    <div
      className="flex h-full flex-col overflow-hidden bg-[#0B0D11]"
      onClick={() => {
        if (addMenuPanelId) setAddMenuPanelId(null);
      }}
    >
      {/* Clean Storyboard Header — live linked to Canvas */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 border-b border-white/[0.08] bg-[#12151C] px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <h1 className="font-display text-sm font-semibold text-slate-100">
            Storyboard
          </h1>
          <span className="text-[11px] sm:text-xs font-medium text-slate-400 tabular-nums">
            {project.aspectRatio}
            {orderedPanels.length > 0 ? ` · ${orderedPanels.length} panels` : ''}
            {` · ${project.nodes.length} nodes`}
            {shots.length > 0 ? ` · ${totalShotSeconds}s` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="storyboard-add-panel-btn"
            onClick={onAddPanel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-3 py-2 sm:py-1.5 text-xs font-medium text-white hover:bg-[#5558E6] whitespace-nowrap"
          >
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            Add Panel
          </button>
          <button
            type="button"
            onClick={() => onAddShot(scenes[0]?.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2 sm:py-1.5 text-xs font-medium text-slate-200 hover:border-white/[0.2] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Shot
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
        <div className="mx-auto max-w-[1220px] space-y-6 sm:space-y-8">
          {/* STORYBOARD CHRONOLOGICAL VIEW */}
          {subView === 'storyboard' && (
            <>
              {/* Sequential Canvas Panels (Beginning -> End) — Live Two-Way Synced */}
              {orderedPanels.length > 0 && (
                <section data-testid="storyboard-panels-section" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <Columns3 className="h-4 w-4 shrink-0 text-[#818CF8]" aria-hidden="true" />
                      <h2 className="font-display text-sm font-semibold text-slate-100">
                        Sequential Panels ({orderedPanels.length})
                      </h2>
                      <span className="hidden sm:inline text-xs text-slate-500">
                        Live linked with Canvas — edits here update your Canvas immediately
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSwitchSubView('canvas')}
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap"
                    >
                      Open Canvas
                    </button>
                  </div>

                  <div
                    data-testid="storyboard-panels-grid"
                    className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
                  >
                    {orderedPanels.map((panel) => {
                      const members = project.nodes.filter((n) => n.panelId === panel.id);
                      const firstVisual = members
                        .map((m) => ({ node: m, img: resolveNodeImage(m, project.assets) }))
                        .find((x) => Boolean(x.img));
                      const seqLabel = formatPanelNumber(panel.order);
                      const isFirst = panel.order <= 1;
                      const isLast = panel.order >= orderedPanels.length;
                      const isMenuOpen = addMenuPanelId === panel.id;

                      return (
                        <article
                          key={panel.id}
                          data-testid={`storyboard-panel-card-${panel.order}`}
                          className="flex flex-col rounded-xl border border-white/[0.09] bg-[#12151C] hover:border-white/[0.16] transition-colors"
                        >
                          {/* Editable Panel Header — Live Linked to Canvas Panel */}
                          <div className="flex items-center justify-between gap-2 rounded-t-xl border-b border-white/[0.07] bg-[#151923] px-3.5 py-2.5">
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              <span className="shrink-0 text-xs font-semibold tabular-nums text-[#818CF8]">
                                {seqLabel}
                              </span>
                              <input
                                type="text"
                                aria-label={`Storyboard Panel ${seqLabel} title`}
                                value={panel.title}
                                onChange={(e) => onRenamePanel(panel.id, e.target.value)}
                                placeholder={`Panel ${seqLabel}`}
                                className="min-w-0 flex-1 truncate rounded bg-transparent px-1 py-0.5 font-display text-sm font-semibold text-slate-100 placeholder-slate-500 focus:bg-white/[0.06] focus:outline-none"
                              />
                            </div>

                            <div className="relative flex shrink-0 items-center gap-0.5">
                              {orderedPanels.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={() => onMovePanelOrder(panel.id, -1)}
                                    aria-label={`Move storyboard panel ${panel.title} earlier`}
                                    title="Move panel earlier"
                                    className="rounded p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 transition-colors"
                                  >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={() => onMovePanelOrder(panel.id, 1)}
                                    aria-label={`Move storyboard panel ${panel.title} later`}
                                    title="Move panel later"
                                    className="rounded p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 transition-colors"
                                  >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                aria-label={`Add node into storyboard panel ${panel.title}`}
                                title="Add node into this panel"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAddMenuPanelId(isMenuOpen ? null : panel.id);
                                }}
                                className="rounded p-1 text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePanel(panel.id)}
                                aria-label={`Delete storyboard panel ${panel.title}`}
                                title="Remove panel (keeps nodes)"
                                className="rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>

                              {isMenuOpen && (
                                <div
                                  role="menu"
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-0 top-8 z-30 w-44 rounded-xl border border-white/[0.12] bg-[#141821] p-1.5 shadow-2xl shadow-black/70"
                                >
                                  <div className="px-2 py-1 text-[10px] font-medium text-slate-400">
                                    Add to Panel {seqLabel}
                                  </div>
                                  {STORYBOARD_NODE_CATEGORIES.map((cat) => {
                                    const def = NODE_DEFINITIONS[cat];
                                    return (
                                      <button
                                        key={cat}
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          onAddNodeInPanel(panel.id, cat);
                                          setAddMenuPanelId(null);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-200 hover:bg-white/[0.08] hover:text-white transition-colors"
                                      >
                                        <span
                                          className="h-2 w-2 shrink-0 rounded-full"
                                          style={{ backgroundColor: def.accentHex }}
                                          aria-hidden="true"
                                        />
                                        <span>{def.shortTitle}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Optional cover image preview from member nodes */}
                          {firstVisual?.img && (
                            <div className="relative aspect-video w-full overflow-hidden border-b border-white/[0.07] bg-[#0B0D11]">
                              <img
                                src={firstVisual.img.url}
                                alt={firstVisual.img.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute left-2.5 bottom-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur">
                                {firstVisual.node.label}
                              </span>
                            </div>
                          )}

                          {/* Editable Beat Summary + Interactive Member Nodes */}
                          <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                            <div className="space-y-3">
                              <input
                                type="text"
                                aria-label={`Storyboard Panel ${seqLabel} beat note`}
                                value={panel.summary ?? ''}
                                onChange={(e) => onUpdatePanelSummary(panel.id, e.target.value)}
                                placeholder="Add beat summary (syncs with Canvas)..."
                                className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-300 placeholder-slate-500 hover:border-white/[0.08] focus:border-[#818CF8]/50 focus:bg-[#0B0D11] focus:outline-none"
                              />

                              {members.length === 0 ? (
                                <p className="rounded-lg border border-dashed border-white/[0.08] px-3 py-4 text-center text-[11px] text-slate-500">
                                  No nodes yet — click <span className="text-slate-300 font-medium">+</span> above to add a concept node directly to this panel.
                                </p>
                              ) : (
                                <ul className="space-y-2">
                                  {members.map((member) => {
                                    const def = NODE_DEFINITIONS[member.category];
                                    const thumb = resolveNodeImage(member, project.assets);
                                    const isEditing = editingMemberId === member.id;
                                    const primaryField = getNodePrimaryText(member);

                                    return (
                                      <li
                                        key={member.id}
                                        className="rounded-lg border border-white/[0.07] bg-[#0B0D11]/85 p-2.5 space-y-2"
                                      >
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                            {thumb ? (
                                              <img
                                                src={thumb.url}
                                                alt={thumb.name}
                                                referrerPolicy="no-referrer"
                                                className="h-9 w-12 shrink-0 rounded object-cover"
                                              />
                                            ) : (
                                              <span
                                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                style={{ backgroundColor: def.accentHex }}
                                                aria-hidden="true"
                                              />
                                            )}
                                            <div className="min-w-0 flex-1">
                                              <div className="truncate text-xs font-medium text-slate-100">
                                                {member.label}
                                              </div>
                                              <div className="truncate text-[10px] text-slate-500">
                                                {def.shortTitle}
                                              </div>
                                            </div>
                                          </div>

                                          <div className="flex shrink-0 items-center gap-0.5">
                                            <label
                                              title={thumb ? 'Change image' : 'Upload image'}
                                              className="cursor-pointer rounded p-1 text-slate-400 hover:bg-white/[0.07] hover:text-white transition-colors"
                                            >
                                              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                                              <input
                                                type="file"
                                                accept="image/*"
                                                aria-label={`Upload image for ${member.label}`}
                                                className="hidden"
                                                onChange={(e) => {
                                                  const f = e.target.files?.[0];
                                                  if (f) onUploadNodeImage(member.id, f);
                                                  e.target.value = '';
                                                }}
                                              />
                                            </label>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setEditingMemberId(isEditing ? null : member.id)
                                              }
                                              aria-label={`Edit ${member.label}`}
                                              title="Edit node inline"
                                              className={`rounded p-1 transition-colors ${
                                                isEditing
                                                  ? 'bg-[#6366F1]/20 text-indigo-300'
                                                  : 'text-slate-400 hover:bg-white/[0.07] hover:text-white'
                                              }`}
                                            >
                                              <Edit3 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => onDeleteNode(member.id)}
                                              aria-label={`Delete ${member.label}`}
                                              title="Delete node"
                                              className="rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        </div>

                                        {!isEditing && primaryField.value && (
                                          <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                                            {primaryField.value}
                                          </p>
                                        )}

                                        {isEditing && (
                                          <div className="space-y-2 border-t border-white/[0.06] pt-2">
                                            <input
                                              type="text"
                                              aria-label={`Node title for ${member.label}`}
                                              value={member.label}
                                              onChange={(e) =>
                                                onUpdateNode(member.id, (n) => ({
                                                  ...n,
                                                  label: e.target.value,
                                                }))
                                              }
                                              className="w-full rounded border border-white/[0.1] bg-[#12151C] px-2 py-1 text-xs text-slate-100 focus:border-[#818CF8] focus:outline-none"
                                            />
                                            <textarea
                                              rows={2}
                                              aria-label={`Node content for ${member.label}`}
                                              value={primaryField.value}
                                              onChange={(e) =>
                                                onUpdateNode(member.id, (n) =>
                                                  updateNodePrimaryText(n, e.target.value)
                                                )
                                              }
                                              placeholder={primaryField.placeholder}
                                              className="w-full rounded border border-white/[0.1] bg-[#12151C] p-2 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none"
                                            />
                                            <div className="flex items-center justify-between gap-2">
                                              <select
                                                aria-label={`Move ${member.label} to panel`}
                                                value={member.panelId ?? ''}
                                                onChange={(e) =>
                                                  onAssignNodePanel(
                                                    member.id,
                                                    e.target.value || undefined
                                                  )
                                                }
                                                className="min-w-0 flex-1 rounded border border-white/[0.1] bg-[#12151C] px-2 py-1 text-[11px] text-slate-200 focus:border-[#818CF8] focus:outline-none"
                                              >
                                                <option value="">Free canvas (unassigned)</option>
                                                {orderedPanels.map((p) => (
                                                  <option key={p.id} value={p.id}>
                                                    {formatPanelNumber(p.order)} · {p.title}
                                                  </option>
                                                ))}
                                              </select>
                                              <button
                                                type="button"
                                                onClick={() => onInspectInCanvas(member.id)}
                                                className="shrink-0 text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                                              >
                                                Canvas
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setEditingMemberId(null)}
                                                className="shrink-0 rounded bg-[#6366F1] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#5558E6]"
                                              >
                                                Done
                                              </button>
                                            </div>
                                          </div>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Unassigned Canvas Nodes — Quick Assign into Any Panel */}
                  {unassignedNodes.length > 0 && (
                    <div className="rounded-xl border border-white/[0.08] bg-[#12151C]/70 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-200">
                          Unassigned Canvas Nodes ({unassignedNodes.length})
                        </h3>
                        <span className="text-[11px] text-slate-500">
                          Assign a panel below to move it directly inside that panel on the Canvas
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {unassignedNodes.map((node) => {
                          const def = NODE_DEFINITIONS[node.category];
                          return (
                            <div
                              key={node.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0B0D11] px-3 py-2"
                            >
                              <button
                                type="button"
                                onClick={() => onInspectInCanvas(node.id)}
                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                              >
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: def.accentHex }}
                                  aria-hidden="true"
                                />
                                <span className="truncate text-xs text-slate-200">
                                  {node.label}
                                </span>
                              </button>
                              <select
                                aria-label={`Assign ${node.label} to panel`}
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    onAssignNodePanel(node.id, e.target.value);
                                  }
                                }}
                                className="rounded border border-white/[0.1] bg-[#12151C] px-2 py-1 text-[11px] text-slate-300 focus:border-[#818CF8] focus:outline-none"
                              >
                                <option value="">Assign panel...</option>
                                {orderedPanels.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {formatPanelNumber(p.order)} · {p.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              )}

              {shots.length === 0 && orderedPanels.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#12151C]/60 p-12 text-center space-y-3">
                  <p className="font-display text-sm font-semibold text-slate-200">
                    No panels or shots in your storyboard yet
                  </p>
                  <p className="text-xs text-slate-400">
                    Start a Beginning-to-End panel sequence or add individual shots — every edit stays live-linked with your Canvas.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={onCreateStarterPanels}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white hover:bg-[#5558E6]"
                    >
                      <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Start with 3 Panels
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddShot(scenes[0]?.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0B0D11] px-4 py-2 text-xs font-medium text-slate-200 hover:border-white/[0.22]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add First Shot
                    </button>
                  </div>
                </div>
              ) : shots.length > 0 ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Drag shot cards to reorder your chronological shot sequence. Edits update your Canvas and Video Prompts immediately.
                    </span>
                  </div>

                  <div
                    data-testid="storyboard-grid"
                    className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
                  >
                    {shots.map((shot) => {
                      const resolvedImg = resolveNodeImage(shot, project.assets);
                      const isEditing = editingShotId === shot.id;

                      return (
                        <article
                          key={shot.id}
                          draggable
                          onDragStart={() => setDraggedShotId(shot.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (draggedShotId && draggedShotId !== shot.id) {
                              onReorderShots(draggedShotId, shot.id);
                            }
                            setDraggedShotId(null);
                          }}
                          className={`flex flex-col overflow-hidden rounded-xl border bg-[#12151C] transition-all ${
                            draggedShotId === shot.id
                              ? 'opacity-50 border-[#818CF8]'
                              : 'border-white/[0.08] hover:border-white/[0.16]'
                          }`}
                        >
                          {/* Top visual viewfinder frame */}
                          <div className="group/frame relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[#0E1118] border-b border-white/[0.06]">
                            {resolvedImg ? (
                              <img
                                src={resolvedImg.url}
                                alt={resolvedImg.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col justify-between p-3.5 bg-[radial-gradient(circle_at_70%_20%,rgba(99,102,241,0.14),transparent_60%)]">
                                <div className="flex items-center justify-end text-[10px] font-medium text-slate-400 tabular-nums pl-24">
                                  <span className="truncate">
                                    {project.aspectRatio} · {shot.data.lensCharacteristics || '35mm'}
                                  </span>
                                </div>
                                <div className="flex flex-col items-center justify-center text-center px-3">
                                  <Film className="h-5 w-5 text-slate-500 mb-1.5" aria-hidden="true" />
                                  <span className="text-xs font-medium text-slate-200 line-clamp-2">
                                    {shot.data.subject || shot.label}
                                  </span>
                                  <span className="mt-1 text-[11px] text-slate-400">
                                    {shot.data.cameraDistance} · {shot.data.cameraAngle}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[10px] font-medium text-slate-500 tabular-nums">
                                  <span className="truncate">{shot.data.cameraMovement}</span>
                                  <span className="shrink-0">{shot.data.durationSec}s</span>
                                </div>
                              </div>
                            )}

                            {/* Drag grip */}
                            <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[11px] font-medium text-slate-200 backdrop-blur tabular-nums">
                              <GripVertical className="h-3 w-3 text-slate-400 cursor-grab" aria-hidden="true" />
                              <span>Shot {shot.data.shotNumber}</span>
                            </div>

                            {/* Quick upload image on storyboard frame */}
                            <label className="absolute right-2.5 bottom-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-[11px] font-medium text-slate-200 opacity-0 backdrop-blur transition-opacity group-hover/frame:opacity-100 hover:bg-black/90">
                              <ImagePlus className="h-3 w-3" aria-hidden="true" />
                              <span>{resolvedImg ? 'Change' : 'Add image'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) onUploadNodeImage(shot.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          {/* Card Body */}
                          <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                                <span className="truncate font-medium text-cyan-300/90">
                                  {shot.data.parentSceneLabel || 'Unassigned Scene'}
                                </span>
                                <span className="inline-flex items-center gap-1 font-medium tabular-nums shrink-0">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {shot.data.durationSec}s
                                </span>
                              </div>

                              {isEditing ? (
                                <div className="space-y-2">
                                  <label className="block">
                                    <span className="sr-only">Shot description</span>
                                    <textarea
                                      rows={3}
                                      value={shot.data.shotDescription}
                                      onChange={(e) =>
                                        onUpdateNode(shot.id, (n) => ({
                                          ...n,
                                          data: {
                                            ...(n.data as ShotNodeData),
                                            shotDescription: e.target.value,
                                          },
                                        }))
                                      }
                                      className="w-full rounded-md border border-[#818CF8]/50 bg-[#0B0D11] p-2 text-xs text-slate-100 focus:outline-none"
                                    />
                                  </label>
                                  <label className="block">
                                    <span className="sr-only">Main motion action</span>
                                    <input
                                      value={shot.data.motionDescription}
                                      onChange={(e) =>
                                        onUpdateNode(shot.id, (n) => ({
                                          ...n,
                                          data: {
                                            ...(n.data as ShotNodeData),
                                            motionDescription: e.target.value,
                                          },
                                        }))
                                      }
                                      placeholder="Main motion / action..."
                                      className="w-full rounded-md border border-white/[0.1] bg-[#0B0D11] px-2 py-1.5 text-xs text-slate-100 focus:outline-none"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => setEditingShotId(null)}
                                    className="rounded bg-[#6366F1] px-2.5 py-1 text-[11px] font-medium text-white"
                                  >
                                    Done Editing
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <h3 className="font-display text-sm font-semibold text-slate-100">
                                    {shot.label}
                                  </h3>
                                  <p className="text-xs leading-relaxed text-slate-300">
                                    {shot.data.shotDescription || 'Describe framing and subject action...'}
                                  </p>
                                  {shot.data.motionDescription && (
                                    <p className="text-[11px] leading-relaxed text-slate-400">
                                      Action: {shot.data.motionDescription}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>

                            <div className="space-y-2.5 border-t border-white/[0.06] pt-3">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
                                <Camera className="h-3 w-3 text-sky-400" aria-hidden="true" />
                                <span>{shot.data.cameraAngle}</span>
                                <span aria-hidden="true">·</span>
                                <span>{shot.data.cameraDistance}</span>
                                <span aria-hidden="true">·</span>
                                <span>{shot.data.cameraMovement}</span>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onInspectInCanvas(shot.id)}
                                  className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                                >
                                  Open in Canvas
                                </button>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingShotId(isEditing ? null : shot.id)
                                    }
                                    aria-label={`Inline edit ${shot.label}`}
                                    className="rounded p-1 text-slate-400 hover:bg-white/[0.07] hover:text-white"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDuplicateNode(shot.id)}
                                    aria-label={`Duplicate ${shot.label}`}
                                    className="rounded p-1 text-slate-400 hover:bg-white/[0.07] hover:text-white"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteNode(shot.id)}
                                    aria-label={`Delete ${shot.label}`}
                                    className="rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          )}

          {/* SCENE LIST TABLE VIEW */}
          {subView === 'scenes' && (
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#151923] text-[11px] font-medium text-slate-400">
                    <th className="px-4 py-3 w-16">#</th>
                    <th className="px-4 py-3">Scene Title & Description</th>
                    <th className="px-4 py-3">Location & Time</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3 text-right w-24">Duration</th>
                    <th className="px-4 py-3 text-right w-28">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-xs">
                  {scenes.map((sc) => (
                    <tr key={sc.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-medium text-slate-300 tabular-nums align-top">
                        S{String(sc.data.sceneNumber).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-3.5 align-top space-y-1">
                        <div className="font-display font-semibold text-slate-100">
                          {sc.data.sceneTitle}
                        </div>
                        <p className="text-slate-400 leading-relaxed max-w-md">
                          {sc.data.sceneDescription}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top text-slate-300">
                        <div>{sc.data.location || '—'}</div>
                        <div className="text-[11px] text-slate-500">{sc.data.timeOfDay}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-slate-300 max-w-xs">
                        {sc.data.narrativePurpose || sc.data.emotionalPurpose || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-200 tabular-nums align-top">
                        {sc.data.estimatedDurationSec}s
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspectInCanvas(sc.id)}
                            className="rounded px-2 py-1 text-[11px] text-indigo-400 hover:bg-white/[0.06]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateNode(sc.id)}
                            aria-label={`Duplicate ${sc.data.sceneTitle}`}
                            className="rounded p-1 text-slate-400 hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNode(sc.id)}
                            aria-label={`Delete ${sc.data.sceneTitle}`}
                            className="rounded p-1 text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {scenes.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                        No scenes planned yet. Click "Add Scene" above to begin breaking down your story.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* SHOT LIST TABLE VIEW */}
          {subView === 'shots' && (
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#151923] text-[11px] font-medium text-slate-400">
                    <th className="px-4 py-3 w-20">Shot</th>
                    <th className="px-4 py-3">Scene</th>
                    <th className="px-4 py-3">Framing & Camera</th>
                    <th className="px-4 py-3">Description & Motion</th>
                    <th className="px-4 py-3 text-right w-20">Dur.</th>
                    <th className="px-4 py-3 text-right w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-xs">
                  {shots.map((sh) => (
                    <tr key={sh.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-semibold text-sky-300 tabular-nums align-top">
                        {sh.data.shotNumber}
                      </td>
                      <td className="px-4 py-3.5 text-slate-300 align-top">
                        {sh.data.parentSceneLabel || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5 align-top space-y-0.5 text-slate-200">
                        <div>
                          {sh.data.cameraDistance} · {sh.data.cameraAngle}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {sh.data.cameraMovement} · {sh.data.lensCharacteristics}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top space-y-1 max-w-md">
                        <div className="text-slate-200">{sh.data.shotDescription}</div>
                        {sh.data.motionDescription && (
                          <div className="text-[11px] text-slate-400">
                            Motion: {sh.data.motionDescription}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-200 tabular-nums align-top">
                        {sh.data.durationSec}s
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onInspectInCanvas(sh.id)}
                            className="rounded px-2 py-1 text-[11px] text-indigo-400 hover:bg-white/[0.06]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNode(sh.id)}
                            aria-label={`Delete shot ${sh.data.shotNumber}`}
                            className="rounded p-1 text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {shots.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                        No shots created yet. Click "Add Shot" above to start your shot list.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
