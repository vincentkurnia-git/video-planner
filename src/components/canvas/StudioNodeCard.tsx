import { memo, useRef, useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  AlertTriangle,
  AudioLines,
  BookOpen,
  Camera,
  Clapperboard,
  FileCheck2,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Lightbulb,
  MapPin,
  Maximize2,
  Palette,
  Scissors,
  StickyNote,
  Trash2,
  User,
  Wind,
  X,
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
  VideoPromptNodeData,
  VisualStyleNodeData,
  WorkflowNode,
} from '../../types/studio';
import { NODE_DEFINITIONS } from '../../engine/nodeRegistry';

export interface StudioFlowNodeData extends Record<string, unknown> {
  workflowNode: WorkflowNode;
  resolvedImage: { url: string; name: string } | null;
  onDelete: (id: string) => void;
  onInspect: (id: string) => void;
  onUploadImage: (nodeId: string, file: File) => void;
  onRemoveImage: (nodeId: string) => void;
  onPreviewImage: (img: { url: string; name: string; nodeLabel: string }) => void;
}

export function getCategoryIcon(category: NodeCategory) {
  switch (category) {
    case 'idea':
      return Lightbulb;
    case 'story':
      return BookOpen;
    case 'character':
      return User;
    case 'environment':
      return MapPin;
    case 'visual_style':
      return Palette;
    case 'scene':
      return Clapperboard;
    case 'shot':
      return Camera;
    case 'motion':
      return Wind;
    case 'image_prompt':
      return ImageIcon;
    case 'video_prompt':
      return Film;
    case 'audio':
      return AudioLines;
    case 'transition':
      return Scissors;
    case 'blueprint':
      return FileCheck2;
    case 'note':
    default:
      return StickyNote;
  }
}

function getNodePreviewLines(node: WorkflowNode): { primary: string; meta: string } {
  switch (node.category) {
    case 'idea': {
      const d = node.data as IdeaNodeData;
      return {
        primary: d.mainConcept || d.videoTitle || 'Write your core video idea...',
        meta: [d.genre, d.mood].filter(Boolean).join(' · ') || 'Concept',
      };
    }
    case 'story': {
      const d = node.data as StoryNodeData;
      return {
        primary: d.logline || d.synopsis || 'Outline beginning, turning point, and ending...',
        meta: d.narrativeStructure,
      };
    }
    case 'character': {
      const d = node.data as CharacterNodeData;
      return {
        primary: d.clothing || d.physicalAppearance || 'Describe look, face, and outfit...',
        meta: [d.characterName, d.characterRole].filter(Boolean).join(' · ') || 'Character',
      };
    }
    case 'environment': {
      const d = node.data as EnvironmentNodeData;
      return {
        primary: d.lighting || d.architecture || d.location || 'Describe setting and lighting...',
        meta: [d.settingType, d.timeOfDay].filter(Boolean).join(' · '),
      };
    }
    case 'visual_style': {
      const d = node.data as VisualStyleNodeData;
      return {
        primary: d.colorGrading || d.lensCharacteristics || 'Choose color palette and film look...',
        meta: d.stylePreset,
      };
    }
    case 'scene': {
      const d = node.data as SceneNodeData;
      return {
        primary: d.sceneDescription || d.sceneTitle || 'Describe what happens in this scene...',
        meta: `Scene ${d.sceneNumber} · ${d.estimatedDurationSec}s`,
      };
    }
    case 'shot': {
      const d = node.data as ShotNodeData;
      return {
        primary: d.shotDescription || d.motionDescription || 'Describe framing and movement...',
        meta: `Shot ${d.shotNumber} · ${d.cameraDistance} · ${d.durationSec}s`,
      };
    }
    case 'motion': {
      const d = node.data as MotionNodeData;
      return {
        primary: d.mainSubjectAction || 'Describe how subject and camera move...',
        meta: `${d.movementSpeed} · ${d.motionIntensity}`,
      };
    }
    case 'image_prompt': {
      const d = node.data as ImagePromptNodeData;
      return {
        primary: d.customPromptOverride || d.referenceInstructions || 'Auto-compiles universal image prompt from connected nodes',
        meta: `Image · ${d.promptKind}`,
      };
    }
    case 'video_prompt': {
      const d = node.data as VideoPromptNodeData;
      return {
        primary: d.customPromptOverride || d.continuityInstructions || 'Auto-compiles universal video prompt from connected nodes',
        meta: `Video · ${d.durationSec}s`,
      };
    }
    case 'audio': {
      const d = node.data as AudioNodeData;
      return {
        primary: d.voiceOver || d.backgroundMusic || d.ambientSound || 'Add voice-over, music, or SFX...',
        meta: d.emotionalTone || 'Audio',
      };
    }
    case 'transition': {
      const d = node.data as TransitionNodeData;
      return {
        primary: d.visualEffectDescription || `${d.fromSegment} -> ${d.toSegment}`,
        meta: `${d.transitionType} · ${d.durationSec}s`,
      };
    }
    case 'blueprint': {
      const d = node.data as BlueprintNodeData;
      return {
        primary: d.productionNotes || 'Compiles your video plan for export.',
        meta: `Export · ${d.exportFormatPreference.toUpperCase()}`,
      };
    }
    case 'note':
    default: {
      const d = node.data as NoteNodeData;
      return {
        primary: d.body || 'Click to jot down a note...',
        meta: d.groupTag || 'Note',
      };
    }
  }
}

export const StudioNodeCard = memo(function StudioNodeCard({
  data,
  selected,
}: NodeProps) {
  const {
    workflowNode,
    resolvedImage,
    onDelete,
    onInspect,
    onUploadImage,
    onRemoveImage,
    onPreviewImage,
  } = data as unknown as StudioFlowNodeData;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const def = NODE_DEFINITIONS[workflowNode.category];
  const Icon = getCategoryIcon(workflowNode.category);
  const preview = getNodePreviewLines(workflowNode);
  const isNote = workflowNode.category === 'note';
  const hasStale = Boolean(workflowNode.staleNotice && workflowNode.staleNotice.length > 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadImage(workflowNode.id, file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadImage(workflowNode.id, file);
    }
  };

  return (
    <div
      data-testid={`canvas-node-${workflowNode.id}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onDoubleClick={() => onInspect(workflowNode.id)}
      className={`group relative w-[264px] rounded-xl border transition-all duration-150 ${
        isNote ? 'bg-[#161922]/95' : 'bg-[#141821]'
      } ${
        isDragOver
          ? 'border-[#818CF8] border-dashed ring-2 ring-[#818CF8]/40 bg-[#1A1F2E]'
          : selected
            ? 'border-[#818CF8] ring-2 ring-[#818CF8]/25 shadow-lg shadow-black/40'
            : 'border-white/[0.09] hover:border-white/[0.18]'
      }`}
    >
      {/* Hidden native file input directly on this node */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label={`Image file input for ${workflowNode.label}`}
        onChange={handleFileChange}
        onClick={(e) => e.stopPropagation()}
        className="hidden"
      />

      {/* Top 2px category accent hairline */}
      <div
        className="h-[2px] w-full rounded-t-xl"
        style={{ backgroundColor: def.accentHex }}
      />

      {/* Input Handle (except Idea & Note) */}
      {workflowNode.category !== 'idea' && workflowNode.category !== 'note' && (
        <Handle
          type="target"
          position={Position.Left}
          style={{ backgroundColor: def.accentHex }}
          aria-label={`Input connection for ${workflowNode.label}`}
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-3.5 pt-3 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
            style={{ backgroundColor: `${def.accentHex}1F`, color: def.accentHex }}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-400 truncate">
              {def.shortTitle}
            </div>
            <h4 className="truncate font-display text-[13px] font-semibold text-slate-100 leading-snug">
              {workflowNode.label}
            </h4>
          </div>
        </div>

        {/* Minimal actions: Upload image + hover-only Delete */}
        <div className="nodrag nopan flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            aria-label={`Upload image to ${workflowNode.label}`}
            title={resolvedImage ? 'Change image' : 'Upload image'}
            className={`rounded p-1 transition-colors ${
              resolvedImage
                ? selected
                  ? 'text-indigo-300 opacity-100 hover:bg-white/[0.08]'
                  : 'text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-white/[0.08]'
                : 'text-slate-400 opacity-65 group-hover:opacity-100 hover:bg-white/[0.08] hover:text-slate-100'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(workflowNode.id);
            }}
            aria-label={`Delete ${workflowNode.label}`}
            title="Delete node"
            className={`rounded p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-opacity duration-150 ${
              selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Direct Node Image Preview (inline inside node + click to enlarge) */}
      {resolvedImage && (
        <div className="nodrag nopan px-3.5 pb-2.5">
          <div
            data-testid={`node-image-preview-${workflowNode.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onPreviewImage({
                url: resolvedImage.url,
                name: resolvedImage.name,
                nodeLabel: workflowNode.label,
              });
            }}
            role="button"
            tabIndex={0}
            aria-label={`Preview image on ${workflowNode.label}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onPreviewImage({
                  url: resolvedImage.url,
                  name: resolvedImage.name,
                  nodeLabel: workflowNode.label,
                });
              }
            }}
            className="group/img relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-lg border border-white/[0.08] bg-[#0B0D11]"
          >
            <img
              src={resolvedImage.url}
              alt={resolvedImage.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-200 group-hover/img:scale-[1.03]"
            />
            <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-1 bg-gradient-to-b from-black/75 to-transparent p-1.5 opacity-0 transition-opacity group-hover/img:opacity-100">
              <span className="inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
                Preview
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  aria-label={`Replace image on ${workflowNode.label}`}
                  className="rounded bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-black/90"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveImage(workflowNode.id);
                  }}
                  aria-label={`Remove image from ${workflowNode.label}`}
                  title="Remove image"
                  className="rounded bg-black/70 p-0.5 text-slate-200 hover:bg-red-500/80 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Body Preview */}
      <div className="px-3.5 pb-3">
        <p className="line-clamp-2 text-[12px] leading-relaxed text-slate-300/90">
          {preview.primary}
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[11px] text-slate-400">
          <span className="truncate font-medium tabular-nums">{preview.meta}</span>
        </div>

        {hasStale && (
          <div className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300">
            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              Updated upstream: {workflowNode.staleNotice!.join(', ')}
            </span>
          </div>
        )}
      </div>

      {/* Drag-and-drop visual overlay */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-[#0B0D11]/80 backdrop-blur-[1px]">
          <span className="rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-medium text-white shadow">
            Drop image here
          </span>
        </div>
      )}

      {/* Output Handle (except Blueprint & Note) */}
      {workflowNode.category !== 'blueprint' && workflowNode.category !== 'note' && (
        <Handle
          type="source"
          position={Position.Right}
          style={{ backgroundColor: def.accentHex }}
          aria-label={`Output connection for ${workflowNode.label}`}
        />
      )}
    </div>
  );
});
