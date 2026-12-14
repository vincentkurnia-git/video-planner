import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ImagePlus,
  Maximize2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AudioNodeData,
  BlueprintNodeData,
  CameraAngle,
  CameraMovement,
  CameraShotDistance,
  CharacterNodeData,
  EnvironmentNodeData,
  IdeaNodeData,
  ImagePromptKind,
  ImagePromptNodeData,
  MotionNodeData,
  NoteNodeData,
  SceneNodeData,
  ShotNodeData,
  StoryNodeData,
  StorytellingStructure,
  TransitionNodeData,
  TransitionType,
  VideoProject,
  VideoPromptNodeData,
  VisualStyleNodeData,
  VisualStylePreset,
  WorkflowNode,
} from '../../types/studio';
import { NODE_DEFINITIONS } from '../../engine/nodeRegistry';
import {
  buildCharacterMasterDescription,
  buildEnvironmentMasterDescription,
  buildVisualStyleGuide,
  resolveNodeImage,
} from '../../engine/workflowEngine';
import { compileImagePrompt, compileVideoPrompt } from '../../engine/promptCompiler';
import { formatPanelNumber, normalizePanelOrder } from '../../engine/panelEngine';

interface NodeInspectorProps {
  project: VideoProject;
  node: WorkflowNode | null;
  onUpdateNode: (nodeId: string, updater: (node: WorkflowNode) => WorkflowNode) => void;
  onAssignNodePanel?: (nodeId: string, panelId: string | undefined) => void;
  onDismissStale: (nodeId: string) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onUploadNodeImage: (nodeId: string, file: File) => void;
  onRemoveNodeImage: (nodeId: string) => void;
  onPreviewImage?: (img: { url: string; name: string; nodeLabel: string }) => void;
  onOpenExport: () => void;
}

const STORY_STRUCTURES: StorytellingStructure[] = [
  'Three-act structure',
  "Hero's journey",
  'Problem-solution',
  'Before-and-after',
  'Documentary structure',
  'Tutorial structure',
  'Commercial storytelling',
];

const STYLE_PRESETS: VisualStylePreset[] = [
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

const CAMERA_ANGLES: CameraAngle[] = [
  'Eye-level',
  'Low angle',
  'High angle',
  "Bird's-eye view",
  "Worm's-eye view",
  'Dutch angle',
  'Over-the-shoulder',
  'POV',
];

const CAMERA_DISTANCES: CameraShotDistance[] = [
  'Extreme wide shot',
  'Wide shot',
  'Full shot',
  'Medium wide shot',
  'Medium shot',
  'Medium close-up',
  'Close-up',
  'Extreme close-up',
];

const CAMERA_MOVEMENTS: CameraMovement[] = [
  'Static',
  'Pan left / right',
  'Tilt up / down',
  'Dolly in / out',
  'Tracking shot',
  'Follow shot',
  'Crane movement',
  'Orbit',
  'Handheld',
  'Zoom in / out',
];

const TRANSITION_TYPES: TransitionType[] = [
  'Cut',
  'Fade in',
  'Fade out',
  'Cross dissolve',
  'Match cut',
  'Whip pan',
  'Speed ramp',
  'Jump cut',
  'Morph transition',
  'Custom transition',
];

const IMAGE_PROMPT_KINDS: ImagePromptKind[] = [
  'Character reference',
  'Character expressions',
  'Character outfits',
  'Environment reference',
  'Scene composition',
  'Storyboard frame',
  'Product reference',
  'Lighting reference',
];

function FieldLabel({ htmlFor, label, hint }: { htmlFor: string; label: string; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 mb-1">
      <label htmlFor={htmlFor} className="text-xs font-medium text-slate-300">
        {label}
      </label>
      {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
    </div>
  );
}

function MoreDetailsSection({
  children,
  label = 'More details',
}: {
  children: React.ReactNode;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-white/[0.07] pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
      >
        <span>{label}</span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
      {open && <div className="mt-3 space-y-3">{children}</div>}
    </div>
  );
}

const inputCls =
  'w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-2.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none transition-colors';

export function NodeInspector({
  project,
  node,
  onUpdateNode,
  onAssignNodePanel,
  onDismissStale,
  onDuplicateNode,
  onDeleteNode,
  onUploadNodeImage,
  onRemoveNodeImage,
  onPreviewImage,
  onOpenExport,
}: NodeInspectorProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allCharacters = useMemo(
    () => project.nodes.filter((n) => n.category === 'character') as WorkflowNode<CharacterNodeData>[],
    [project.nodes]
  );
  const allEnvironments = useMemo(
    () => project.nodes.filter((n) => n.category === 'environment') as WorkflowNode<EnvironmentNodeData>[],
    [project.nodes]
  );
  const allScenes = useMemo(
    () =>
      (project.nodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[]).sort(
        (a, b) => a.data.sceneNumber - b.data.sceneNumber
      ),
    [project.nodes]
  );

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  if (!node) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <p className="font-display text-sm font-semibold text-slate-200">
          Select a node
        </p>
        <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-slate-400">
          Click any card on the canvas to edit its details or attach a reference image.
        </p>
      </div>
    );
  }

  const def = NODE_DEFINITIONS[node.category];
  const resolvedImage = resolveNodeImage(node, project.assets);

  const patchData = (partial: Record<string, unknown>) => {
    onUpdateNode(node.id, (n) => ({
      ...n,
      data: { ...n.data, ...partial },
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadNodeImage(node.id, file);
    }
    e.target.value = '';
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 py-4 space-y-4">
      {/* Clean Header */}
      <div className="space-y-2.5 border-b border-white/[0.08] pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-xs font-medium"
            style={{ color: def.accentHex }}
          >
            {def.shortTitle}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicateNode(node.id)}
              aria-label="Duplicate node"
              title="Duplicate"
              className="rounded-md p-1.5 text-slate-400 hover:bg-white/[0.07] hover:text-slate-100 transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteNode(node.id)}
              aria-label="Delete node"
              title="Delete"
              className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="inspector-node-label" label="Title" />
          <input
            id="inspector-node-label"
            type="text"
            value={node.label}
            onChange={(e) =>
              onUpdateNode(node.id, (n) => ({ ...n, label: e.target.value }))
            }
            className={inputCls}
          />
        </div>

        {onAssignNodePanel && (project.panels?.length ?? 0) > 0 && (
          <div>
            <FieldLabel htmlFor="inspector-node-panel" label="Storyboard Panel" />
            <select
              id="inspector-node-panel"
              value={node.panelId ?? ''}
              onChange={(e) =>
                onAssignNodePanel(node.id, e.target.value ? e.target.value : undefined)
              }
              className={inputCls}
            >
              <option value="">Free canvas (unassigned)</option>
              {normalizePanelOrder(project.panels ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {formatPanelNumber(p.order)} · {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Direct Node Image Upload / Preview */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-slate-300">Reference Image</span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          aria-label="Upload image for selected node"
          onChange={handleFileChange}
          className="hidden"
        />

        {resolvedImage ? (
          <div
            data-testid="inspector-node-image"
            className="group relative aspect-video w-full overflow-hidden rounded-lg border border-white/[0.1] bg-[#0B0D11]"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file && file.type.startsWith('image/')) {
                onUploadNodeImage(node.id, file);
              }
            }}
          >
            <img
              src={resolvedImage.url}
              alt={resolvedImage.name}
              referrerPolicy="no-referrer"
              onClick={() =>
                onPreviewImage?.({
                  url: resolvedImage.url,
                  name: resolvedImage.name,
                  nodeLabel: node.label,
                })
              }
              className="h-full w-full cursor-zoom-in object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-2">
              <span className="truncate text-[11px] text-slate-200 max-w-[120px]">
                {resolvedImage.name}
              </span>
              <div className="flex items-center gap-1">
                {onPreviewImage && (
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewImage({
                        url: resolvedImage.url,
                        name: resolvedImage.name,
                        nodeLabel: node.label,
                      })
                    }
                    aria-label="Preview full image"
                    title="Preview full size"
                    className="rounded bg-white/15 p-1 text-white hover:bg-white/25 backdrop-blur"
                  >
                    <Maximize2 className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/25 backdrop-blur"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveNodeImage(node.id)}
                  aria-label="Remove reference image"
                  className="rounded bg-white/15 p-1 text-slate-200 hover:bg-red-500/70 hover:text-white backdrop-blur"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file && file.type.startsWith('image/')) {
                onUploadNodeImage(node.id, file);
              }
            }}
            className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed py-5 text-center transition-colors ${
              isDragOver
                ? 'border-[#818CF8] bg-[#6366F1]/10 text-indigo-200'
                : 'border-white/[0.14] bg-[#0B0D11]/60 text-slate-400 hover:border-white/[0.26] hover:text-slate-200'
            }`}
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium">Upload or drop image</span>
          </button>
        )}
      </div>

      {/* Gentle Upstream Change Notice */}
      {node.staleNotice && node.staleNotice.length > 0 && (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
            <span>Updated upstream: {node.staleNotice.join(', ')}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismissStale(node.id)}
            aria-label="Dismiss update notice"
            className="text-amber-300/70 hover:text-amber-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Essentials-first Forms by Node Type */}
      {node.category === 'idea' && (() => {
        const d = node.data as IdeaNodeData;
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-mainConcept" label="Main Concept" />
              <textarea id="f-mainConcept" rows={3} value={d.mainConcept} onChange={(e) => patchData({ mainConcept: e.target.value })} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-genre" label="Genre" />
                <input id="f-genre" value={d.genre} onChange={(e) => patchData({ genre: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-mood" label="Mood" />
                <input id="f-mood" value={d.mood} onChange={(e) => patchData({ mood: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="f-creativeDirection" label="Creative Direction" />
              <textarea id="f-creativeDirection" rows={2} value={d.creativeDirection} onChange={(e) => patchData({ creativeDirection: e.target.value })} className={inputCls} />
            </div>

            <MoreDetailsSection>
              <div>
                <FieldLabel htmlFor="f-videoTitle" label="Video Title" />
                <input id="f-videoTitle" value={d.videoTitle} onChange={(e) => patchData({ videoTitle: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-videoObjective" label="Objective" />
                <textarea id="f-videoObjective" rows={2} value={d.videoObjective} onChange={(e) => patchData({ videoObjective: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-targetAudience" label="Target Audience" />
                <input id="f-targetAudience" value={d.targetAudience} onChange={(e) => patchData({ targetAudience: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-coreMessage" label="Core Message" />
                <input id="f-coreMessage" value={d.coreMessage} onChange={(e) => patchData({ coreMessage: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-inspiration" label="Inspiration" />
                <input id="f-inspiration" value={d.inspiration} onChange={(e) => patchData({ inspiration: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'story' && (() => {
        const d = node.data as StoryNodeData;
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-logline" label="Logline" hint="1 sentence" />
              <textarea id="f-logline" rows={2} value={d.logline} onChange={(e) => patchData({ logline: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-synopsis" label="Story Summary" />
              <textarea id="f-synopsis" rows={3} value={d.synopsis} onChange={(e) => patchData({ synopsis: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-narrativeStructure" label="Structure" />
              <select
                id="f-narrativeStructure"
                value={d.narrativeStructure}
                onChange={(e) => patchData({ narrativeStructure: e.target.value })}
                className={inputCls}
              >
                {STORY_STRUCTURES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <MoreDetailsSection label="Story beats">
              <div>
                <FieldLabel htmlFor="f-beginning" label="Beginning" />
                <textarea id="f-beginning" rows={2} value={d.beginning} onChange={(e) => patchData({ beginning: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-conflict" label="Turning Point" />
                <textarea id="f-conflict" rows={2} value={d.conflict} onChange={(e) => patchData({ conflict: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-climax" label="Climax" />
                <textarea id="f-climax" rows={2} value={d.climax} onChange={(e) => patchData({ climax: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-ending" label="Ending" />
                <textarea id="f-ending" rows={2} value={d.ending} onChange={(e) => patchData({ ending: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-mainEmotion" label="Emotional Experience" />
                <input id="f-mainEmotion" value={d.mainEmotionalExperience} onChange={(e) => patchData({ mainEmotionalExperience: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'character' && (() => {
        const d = node.data as CharacterNodeData;
        const masterDesc = buildCharacterMasterDescription(d);
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-charName" label="Name" />
                <input id="f-charName" value={d.characterName} onChange={(e) => patchData({ characterName: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-charRole" label="Role" />
                <input id="f-charRole" value={d.characterRole} onChange={(e) => patchData({ characterRole: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="f-charPhysical" label="Appearance" />
              <textarea id="f-charPhysical" rows={2} value={d.physicalAppearance} onChange={(e) => patchData({ physicalAppearance: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-charClothing" label="Wardrobe" />
              <textarea id="f-charClothing" rows={2} value={d.clothing} onChange={(e) => patchData({ clothing: e.target.value })} className={inputCls} />
            </div>

            <MoreDetailsSection>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel htmlFor="f-charAge" label="Age" />
                  <input id="f-charAge" value={d.age} onChange={(e) => patchData({ age: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <FieldLabel htmlFor="f-charGender" label="Presentation" />
                  <input id="f-charGender" value={d.genderPresentation} onChange={(e) => patchData({ genderPresentation: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="f-charFace" label="Facial Features" />
                <input id="f-charFace" value={d.facialFeatures} onChange={(e) => patchData({ facialFeatures: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-charHair" label="Hairstyle" />
                <input id="f-charHair" value={d.hairstyle} onChange={(e) => patchData({ hairstyle: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-charAcc" label="Accessories" />
                <input id="f-charAcc" value={d.accessories} onChange={(e) => patchData({ accessories: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-charConsistency" label="Consistency Rule" />
                <textarea id="f-charConsistency" rows={2} value={d.consistencyNotes} onChange={(e) => patchData({ consistencyNotes: e.target.value })} className={inputCls} />
              </div>
              <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">Compiled Description</span>
                  <button
                    type="button"
                    onClick={() => copyText('char-master', masterDesc)}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                  >
                    {copiedId === 'char-master' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedId === 'char-master' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">{masterDesc}</p>
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'environment' && (() => {
        const d = node.data as EnvironmentNodeData;
        const masterEnv = buildEnvironmentMasterDescription(d);
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-envName" label="Location Name" />
              <input id="f-envName" value={d.environmentName} onChange={(e) => patchData({ environmentName: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-envArch" label="Look & Architecture" />
              <textarea id="f-envArch" rows={2} value={d.architecture} onChange={(e) => patchData({ architecture: e.target.value })} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-envTime" label="Time of Day" />
                <input id="f-envTime" value={d.timeOfDay} onChange={(e) => patchData({ timeOfDay: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-envLight" label="Lighting" />
                <input id="f-envLight" value={d.lighting} onChange={(e) => patchData({ lighting: e.target.value })} className={inputCls} />
              </div>
            </div>

            <MoreDetailsSection>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel htmlFor="f-envType" label="Setting" />
                  <select id="f-envType" value={d.settingType} onChange={(e) => patchData({ settingType: e.target.value })} className={inputCls}>
                    <option value="Exterior">Exterior</option>
                    <option value="Interior">Interior</option>
                    <option value="Interior / Exterior">Interior / Exterior</option>
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="f-envWeather" label="Weather" />
                  <input id="f-envWeather" value={d.weather} onChange={(e) => patchData({ weather: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="f-envBg" label="Background Elements" />
                <textarea id="f-envBg" rows={2} value={d.backgroundElements} onChange={(e) => patchData({ backgroundElements: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-envPalette" label="Color Palette" />
                <input id="f-envPalette" value={d.colorPalette} onChange={(e) => patchData({ colorPalette: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-envAtm" label="Atmosphere" />
                <input id="f-envAtm" value={d.atmosphere} onChange={(e) => patchData({ atmosphere: e.target.value })} className={inputCls} />
              </div>
              <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">Compiled Location</span>
                  <button
                    type="button"
                    onClick={() => copyText('env-master', masterEnv)}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                  >
                    {copiedId === 'env-master' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedId === 'env-master' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">{masterEnv}</p>
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'visual_style' && (() => {
        const d = node.data as VisualStyleNodeData;
        const guide = buildVisualStyleGuide(d);
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-stylePreset" label="Style Preset" />
              <select id="f-stylePreset" value={d.stylePreset} onChange={(e) => patchData({ stylePreset: e.target.value })} className={inputCls}>
                {STYLE_PRESETS.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="f-styleColor" label="Color Grading" />
              <input id="f-styleColor" value={d.colorGrading} onChange={(e) => patchData({ colorGrading: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-styleLight" label="Lighting Style" />
              <textarea id="f-styleLight" rows={2} value={d.lightingStyle} onChange={(e) => patchData({ lightingStyle: e.target.value })} className={inputCls} />
            </div>

            <MoreDetailsSection>
              <div>
                <FieldLabel htmlFor="f-styleLens" label="Lens" />
                <input id="f-styleLens" value={d.lensCharacteristics} onChange={(e) => patchData({ lensCharacteristics: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-styleTexture" label="Film Texture" />
                <input id="f-styleTexture" value={d.filmTexture} onChange={(e) => patchData({ filmTexture: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-styleRender" label="Rendering Aesthetic" />
                <input id="f-styleRender" value={d.renderingAesthetic} onChange={(e) => patchData({ renderingAesthetic: e.target.value })} className={inputCls} />
              </div>
              <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">Compiled Style</span>
                  <button
                    type="button"
                    onClick={() => copyText('style-guide', guide)}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                  >
                    {copiedId === 'style-guide' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedId === 'style-guide' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">{guide}</p>
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'scene' && (() => {
        const d = node.data as SceneNodeData;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <FieldLabel htmlFor="f-scNum" label="Scene #" />
                <input
                  id="f-scNum"
                  type="number"
                  min={1}
                  value={d.sceneNumber}
                  onChange={(e) => patchData({ sceneNumber: Number(e.target.value) || 1 })}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="col-span-2">
                <FieldLabel htmlFor="f-scDur" label="Duration (sec)" />
                <input
                  id="f-scDur"
                  type="number"
                  min={1}
                  value={d.estimatedDurationSec}
                  onChange={(e) => patchData({ estimatedDurationSec: Number(e.target.value) || 4 })}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="f-scTitle" label="Scene Title" />
              <input id="f-scTitle" value={d.sceneTitle} onChange={(e) => patchData({ sceneTitle: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-scDesc" label="What Happens" />
              <textarea id="f-scDesc" rows={3} value={d.sceneDescription} onChange={(e) => patchData({ sceneDescription: e.target.value })} className={inputCls} />
            </div>

            <MoreDetailsSection>
              {allEnvironments.length > 0 && (
                <div>
                  <FieldLabel htmlFor="f-scLinkEnv" label="Linked Location" />
                  <select
                    id="f-scLinkEnv"
                    value={d.linkedEnvironmentNodeId || ''}
                    onChange={(e) => {
                      const env = allEnvironments.find((x) => x.id === e.target.value);
                      patchData({
                        linkedEnvironmentNodeId: e.target.value,
                        location: env ? env.data.environmentName : d.location,
                        timeOfDay: env ? env.data.timeOfDay : d.timeOfDay,
                      });
                    }}
                    className={inputCls}
                  >
                    <option value="">None</option>
                    {allEnvironments.map((env) => (
                      <option key={env.id} value={env.id}>
                        {env.data.environmentName || env.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {allCharacters.length > 0 && (
                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-1.5">
                    Characters in Scene
                  </span>
                  <div className="space-y-1">
                    {allCharacters.map((char) => {
                      const checked = (d.linkedCharacterNodeIds || []).includes(char.id);
                      return (
                        <label
                          key={char.id}
                          className="flex items-center gap-2 rounded-md border border-white/[0.07] bg-[#0B0D11] px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const prev = d.linkedCharacterNodeIds || [];
                              const next = e.target.checked
                                ? [...prev, char.id]
                                : prev.filter((id) => id !== char.id);
                              const names = allCharacters
                                .filter((c) => next.includes(c.id))
                                .map((c) => c.data.characterName)
                                .join(', ');
                              patchData({ linkedCharacterNodeIds: next, charactersInvolved: names });
                            }}
                            className="rounded border-white/20 bg-transparent accent-[#6366F1]"
                          />
                          <span>{char.data.characterName || char.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel htmlFor="f-scLoc" label="Location" />
                  <input id="f-scLoc" value={d.location} onChange={(e) => patchData({ location: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <FieldLabel htmlFor="f-scTime" label="Time of Day" />
                  <input id="f-scTime" value={d.timeOfDay} onChange={(e) => patchData({ timeOfDay: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="f-scEmo" label="Emotional Purpose" />
                <input id="f-scEmo" value={d.emotionalPurpose} onChange={(e) => patchData({ emotionalPurpose: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'shot' && (() => {
        const d = node.data as ShotNodeData;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-shNum" label="Shot #" />
                <input id="f-shNum" value={d.shotNumber} onChange={(e) => patchData({ shotNumber: e.target.value })} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <FieldLabel htmlFor="f-shDur" label="Duration (sec)" />
                <input
                  id="f-shDur"
                  type="number"
                  min={1}
                  max={30}
                  value={d.durationSec}
                  onChange={(e) => patchData({ durationSec: Number(e.target.value) || 4 })}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="f-shDesc" label="Shot Description" />
              <textarea id="f-shDesc" rows={3} value={d.shotDescription} onChange={(e) => patchData({ shotDescription: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-shMotion" label="Motion" />
              <textarea id="f-shMotion" rows={2} value={d.motionDescription} onChange={(e) => patchData({ motionDescription: e.target.value })} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-shDist" label="Framing" />
                <select id="f-shDist" value={d.cameraDistance} onChange={(e) => patchData({ cameraDistance: e.target.value })} className={inputCls}>
                  {CAMERA_DISTANCES.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="f-shMove" label="Camera Move" />
                <select id="f-shMove" value={d.cameraMovement} onChange={(e) => patchData({ cameraMovement: e.target.value })} className={inputCls}>
                  {CAMERA_MOVEMENTS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            <MoreDetailsSection label="Camera & lighting details">
              <div>
                <FieldLabel htmlFor="f-shParent" label="Parent Scene" />
                <select
                  id="f-shParent"
                  value={d.parentSceneNodeId}
                  onChange={(e) => {
                    const sc = allScenes.find((s) => s.id === e.target.value);
                    patchData({
                      parentSceneNodeId: e.target.value,
                      parentSceneLabel: sc ? `Scene ${sc.data.sceneNumber}: ${sc.data.sceneTitle}` : d.parentSceneLabel,
                    });
                  }}
                  className={inputCls}
                >
                  <option value="">Unassigned</option>
                  {allScenes.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      Scene {sc.data.sceneNumber}: {sc.data.sceneTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel htmlFor="f-shAngle" label="Angle" />
                  <select id="f-shAngle" value={d.cameraAngle} onChange={(e) => patchData({ cameraAngle: e.target.value })} className={inputCls}>
                    {CAMERA_ANGLES.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="f-shLens" label="Lens" />
                  <input id="f-shLens" value={d.lensCharacteristics} onChange={(e) => patchData({ lensCharacteristics: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="f-shSubj" label="Subject" />
                <input id="f-shSubj" value={d.subject} onChange={(e) => patchData({ subject: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-shLight" label="Lighting" />
                <input id="f-shLight" value={d.lighting} onChange={(e) => patchData({ lighting: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'motion' && (() => {
        const d = node.data as MotionNodeData;
        const beats = d.chronologicalBeats || [];
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-motMain" label="Main Action" />
              <textarea id="f-motMain" rows={2} value={d.mainSubjectAction} onChange={(e) => patchData({ mainSubjectAction: e.target.value })} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-motSpeed" label="Speed" />
                <select id="f-motSpeed" value={d.movementSpeed} onChange={(e) => patchData({ movementSpeed: e.target.value })} className={inputCls}>
                  {['Very Slow', 'Slow', 'Natural', 'Brisk', 'Fast'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="f-motInt" label="Intensity" />
                <select id="f-motInt" value={d.motionIntensity} onChange={(e) => patchData({ motionIntensity: e.target.value })} className={inputCls}>
                  {['Subtle', 'Moderate', 'Dynamic', 'Intense'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <MoreDetailsSection label="Timeline beats & cues">
              <div>
                <FieldLabel htmlFor="f-motSec" label="Environment Motion" />
                <textarea id="f-motSec" rows={2} value={d.secondaryActions} onChange={(e) => patchData({ secondaryActions: e.target.value })} className={inputCls} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Beats</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchData({
                        chronologicalBeats: [
                          ...beats,
                          {
                            id: `beat-${Date.now()}`,
                            timeRange: `${beats.length * 2}-${beats.length * 2 + 2}s`,
                            action: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                  >
                    <Plus className="h-3 w-3" /> Add Beat
                  </button>
                </div>
                {beats.map((beat, idx) => (
                  <div key={beat.id} className="flex items-start gap-1.5">
                    <input
                      aria-label={`Beat ${idx + 1} time range`}
                      value={beat.timeRange}
                      onChange={(e) => {
                        const next = beats.map((b) =>
                          b.id === beat.id ? { ...b, timeRange: e.target.value } : b
                        );
                        patchData({ chronologicalBeats: next });
                      }}
                      className="w-16 shrink-0 rounded-md border border-white/[0.1] bg-[#0B0D11] px-2 py-1.5 text-[11px] font-medium tabular-nums text-slate-200 focus:border-[#818CF8] focus:outline-none"
                    />
                    <input
                      aria-label={`Beat ${idx + 1} action`}
                      value={beat.action}
                      placeholder="Action..."
                      onChange={(e) => {
                        const next = beats.map((b) =>
                          b.id === beat.id ? { ...b, action: e.target.value } : b
                        );
                        patchData({ chronologicalBeats: next });
                      }}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      aria-label={`Remove beat ${idx + 1}`}
                      onClick={() =>
                        patchData({
                          chronologicalBeats: beats.filter((b) => b.id !== beat.id),
                        })
                      }
                      className="p-1.5 text-slate-500 hover:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'image_prompt' && (() => {
        const d = node.data as ImagePromptNodeData;
        const compiled = compileImagePrompt(project, node as WorkflowNode<ImagePromptNodeData>, 'Generic');
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-imgKind" label="Type" />
              <select id="f-imgKind" value={d.promptKind} onChange={(e) => patchData({ promptKind: e.target.value })} className={inputCls}>
                {IMAGE_PROMPT_KINDS.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400">Compiled Prompt</span>
                <button
                  type="button"
                  onClick={() => copyText('compiled-img', compiled.prompt)}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  {copiedId === 'compiled-img' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copiedId === 'compiled-img' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                {compiled.prompt}
              </p>
            </div>

            <MoreDetailsSection label="Override & negative prompt">
              <div>
                <FieldLabel htmlFor="f-imgOverride" label="Manual Override" />
                <textarea id="f-imgOverride" rows={3} value={d.customPromptOverride} onChange={(e) => patchData({ customPromptOverride: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-imgNeg" label="Negative Prompt" />
                <input id="f-imgNeg" value={d.negativePrompt} onChange={(e) => patchData({ negativePrompt: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'video_prompt' && (() => {
        const d = node.data as VideoPromptNodeData;
        const compiled = compileVideoPrompt(project, node as WorkflowNode<VideoPromptNodeData>, 'Generic');
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-vidDur" label="Clip Duration (sec)" />
              <input
                id="f-vidDur"
                type="number"
                min={2}
                max={20}
                value={d.durationSec}
                onChange={(e) => patchData({ durationSec: Number(e.target.value) || 5 })}
                className={`${inputCls} tabular-nums`}
              />
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#0B0D11] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400">Compiled Video Prompt</span>
                <button
                  type="button"
                  onClick={() => copyText('compiled-vid', compiled.prompt)}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  {copiedId === 'compiled-vid' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copiedId === 'compiled-vid' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                {compiled.prompt}
              </pre>
            </div>

            <MoreDetailsSection label="Override & continuity">
              <div>
                <FieldLabel htmlFor="f-vidOverride" label="Manual Override" />
                <textarea id="f-vidOverride" rows={3} value={d.customPromptOverride} onChange={(e) => patchData({ customPromptOverride: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-vidCont" label="Continuity Notes" />
                <textarea id="f-vidCont" rows={2} value={d.continuityInstructions} onChange={(e) => patchData({ continuityInstructions: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'audio' && (() => {
        const d = node.data as AudioNodeData;
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-audVO" label="Voice-Over / Dialogue" />
              <textarea id="f-audVO" rows={2} value={d.voiceOver} onChange={(e) => patchData({ voiceOver: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-audMusic" label="Music" />
              <textarea id="f-audMusic" rows={2} value={d.backgroundMusic} onChange={(e) => patchData({ backgroundMusic: e.target.value })} className={inputCls} />
            </div>
            <div>
              <FieldLabel htmlFor="f-audSfx" label="Sound Effects" />
              <input id="f-audSfx" value={d.soundEffects} onChange={(e) => patchData({ soundEffects: e.target.value })} className={inputCls} />
            </div>
            <MoreDetailsSection>
              <div>
                <FieldLabel htmlFor="f-audAmb" label="Ambient Sound" />
                <input id="f-audAmb" value={d.ambientSound} onChange={(e) => patchData({ ambientSound: e.target.value })} className={inputCls} />
              </div>
              <div>
                <FieldLabel htmlFor="f-audTone" label="Emotional Tone" />
                <input id="f-audTone" value={d.emotionalTone} onChange={(e) => patchData({ emotionalTone: e.target.value })} className={inputCls} />
              </div>
            </MoreDetailsSection>
          </div>
        );
      })()}

      {node.category === 'transition' && (() => {
        const d = node.data as TransitionNodeData;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="f-trType" label="Transition" />
                <select id="f-trType" value={d.transitionType} onChange={(e) => patchData({ transitionType: e.target.value })} className={inputCls}>
                  {TRANSITION_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="f-trDur" label="Duration (sec)" />
                <input
                  id="f-trDur"
                  type="number"
                  step={0.1}
                  min={0}
                  value={d.durationSec}
                  onChange={(e) => patchData({ durationSec: Number(e.target.value) || 0 })}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="f-trDesc" label="Visual Effect" />
              <textarea id="f-trDesc" rows={2} value={d.visualEffectDescription} onChange={(e) => patchData({ visualEffectDescription: e.target.value })} className={inputCls} />
            </div>
          </div>
        );
      })()}

      {node.category === 'blueprint' && (() => {
        const d = node.data as BlueprintNodeData;
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-bpNotes" label="Production Notes" />
              <textarea id="f-bpNotes" rows={4} value={d.productionNotes} onChange={(e) => patchData({ productionNotes: e.target.value })} className={inputCls} />
            </div>
            <button
              type="button"
              onClick={onOpenExport}
              className="w-full rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors"
            >
              Open Export Blueprint
            </button>
          </div>
        );
      })()}

      {node.category === 'note' && (() => {
        const d = node.data as NoteNodeData;
        return (
          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="f-noteBody" label="Note" />
              <textarea id="f-noteBody" rows={5} value={d.body} onChange={(e) => patchData({ body: e.target.value })} className={inputCls} />
            </div>
          </div>
        );
      })()}
    </div>
  );
}
