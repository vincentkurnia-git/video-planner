export type VideoCategory =
  | 'Cinematic Short Film'
  | 'TikTok / Reels / Shorts'
  | 'YouTube Video'
  | 'Advertisement / Commercial'
  | 'Product Showcase'
  | 'Educational Video'
  | 'Tutorial / Explainer'
  | 'Music Video'
  | 'Animation'
  | 'Storytelling / Documentary'
  | 'AI Character Content'
  | 'Other / Custom';

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

export type ProductionComplexity = 'Beginner' | 'Standard' | 'Advanced';

export type ExperienceMode = 'guided' | 'advanced';

export type WorkspaceView =
  | 'dashboard'
  | 'projects'
  | 'templates'
  | 'canvas'
  | 'storyboard'
  | 'scenes'
  | 'shots'
  | 'assets'
  | 'characters'
  | 'environments'
  | 'prompts'
  | 'blueprint'
  | 'guide'
  | 'settings';

export type NodeCategory =
  | 'idea'
  | 'story'
  | 'character'
  | 'environment'
  | 'visual_style'
  | 'scene'
  | 'shot'
  | 'motion'
  | 'image_prompt'
  | 'video_prompt'
  | 'audio'
  | 'transition'
  | 'blueprint'
  | 'note';

export type ConnectionKind = 'flow' | 'reference' | 'dependency';

export type StorytellingStructure =
  | 'Three-act structure'
  | "Hero's journey"
  | 'Problem-solution'
  | 'Before-and-after'
  | 'Documentary structure'
  | 'Tutorial structure'
  | 'Commercial storytelling';

export type VisualStylePreset =
  | 'Realistic'
  | 'Photorealistic'
  | 'Cinematic'
  | 'Anime'
  | '3D Animation'
  | 'Pixar-inspired 3D aesthetic'
  | 'Cartoon'
  | 'Documentary'
  | 'Cyberpunk'
  | 'Fantasy'
  | 'Vintage'
  | 'Commercial photography'
  | 'Minimalist'
  | 'Custom style';

export type CameraAngle =
  | 'Eye-level'
  | 'Low angle'
  | 'High angle'
  | "Bird's-eye view"
  | "Worm's-eye view"
  | 'Dutch angle'
  | 'Over-the-shoulder'
  | 'POV';

export type CameraShotDistance =
  | 'Extreme wide shot'
  | 'Wide shot'
  | 'Full shot'
  | 'Medium wide shot'
  | 'Medium shot'
  | 'Medium close-up'
  | 'Close-up'
  | 'Extreme close-up';

export type CameraMovement =
  | 'Static'
  | 'Pan left / right'
  | 'Tilt up / down'
  | 'Dolly in / out'
  | 'Tracking shot'
  | 'Follow shot'
  | 'Crane movement'
  | 'Orbit'
  | 'Handheld'
  | 'Zoom in / out';

export type TransitionType =
  | 'Cut'
  | 'Fade in'
  | 'Fade out'
  | 'Cross dissolve'
  | 'Match cut'
  | 'Whip pan'
  | 'Speed ramp'
  | 'Jump cut'
  | 'Morph transition'
  | 'Custom transition';

export type ImageToolTarget = 'Midjourney' | 'Flux' | 'Ideogram' | 'Generic';

export type ImagePromptKind =
  | 'Character reference'
  | 'Character expressions'
  | 'Character outfits'
  | 'Environment reference'
  | 'Scene composition'
  | 'Storyboard frame'
  | 'Product reference'
  | 'Lighting reference';

export type VideoToolTarget =
  | 'Runway'
  | 'Kling'
  | 'Veo'
  | 'Sora'
  | 'Higgsfield'
  | 'Generic';

export type AssetCategory =
  | 'Character Reference'
  | 'Environment Reference'
  | 'Moodboard'
  | 'Style Reference'
  | 'Product Image'
  | 'Storyboard Frame'
  | 'Other Reference';

export interface IdeaNodeData {
  videoTitle: string;
  mainConcept: string;
  videoObjective: string;
  targetAudience: string;
  coreMessage: string;
  genre: string;
  mood: string;
  inspiration: string;
  creativeDirection: string;
}

export interface StoryNodeData {
  storyTitle: string;
  logline: string;
  synopsis: string;
  beginning: string;
  conflict: string;
  climax: string;
  ending: string;
  narrativeStructure: StorytellingStructure;
  mainEmotionalExperience: string;
}

export interface CharacterNodeData {
  characterName: string;
  characterRole: string;
  age: string;
  genderPresentation: string;
  physicalAppearance: string;
  facialFeatures: string;
  hairstyle: string;
  clothing: string;
  accessories: string;
  personality: string;
  bodyLanguage: string;
  voiceCharacteristics: string;
  characterBackground: string;
  consistencyNotes: string;
  expressionVariations: string;
  outfitVariations: string;
  referenceAssetIds: string[];
}

export interface EnvironmentNodeData {
  environmentName: string;
  location: string;
  settingType: 'Interior' | 'Exterior' | 'Interior / Exterior';
  timeOfDay: string;
  weather: string;
  architecture: string;
  backgroundElements: string;
  environmentalDetails: string;
  colorPalette: string;
  lighting: string;
  atmosphere: string;
  mood: string;
  referenceAssetIds: string[];
}

export interface VisualStyleNodeData {
  stylePreset: VisualStylePreset;
  customStyleNotes: string;
  colorGrading: string;
  contrast: string;
  saturation: string;
  lightingStyle: string;
  filmTexture: string;
  visualReferences: string;
  lensCharacteristics: string;
  renderingAesthetic: string;
  referenceAssetIds: string[];
}

export interface SceneNodeData {
  sceneNumber: number;
  sceneTitle: string;
  sceneDescription: string;
  location: string;
  charactersInvolved: string;
  timeOfDay: string;
  emotionalPurpose: string;
  narrativePurpose: string;
  estimatedDurationSec: number;
  requiredVisualAssets: string;
  linkedCharacterNodeIds: string[];
  linkedEnvironmentNodeId: string;
}

export interface ShotNodeData {
  shotNumber: string;
  parentSceneNodeId: string;
  parentSceneLabel: string;
  shotDescription: string;
  subject: string;
  subjectPosition: string;
  composition: string;
  foreground: string;
  background: string;
  cameraAngle: CameraAngle;
  cameraDistance: CameraShotDistance;
  cameraMovement: CameraMovement;
  lensCharacteristics: string;
  lighting: string;
  durationSec: number;
  motionDescription: string;
  visualFocus: string;
  referenceAssetId: string;
}

export interface MotionBeat {
  id: string;
  timeRange: string;
  action: string;
}

export interface MotionNodeData {
  mainSubjectAction: string;
  secondaryActions: string;
  characterMovement: string;
  facialExpressions: string;
  bodyMovement: string;
  objectMovement: string;
  environmentalMovement: string;
  cameraMovement: string;
  movementSpeed: 'Very Slow' | 'Slow' | 'Natural' | 'Brisk' | 'Fast';
  motionIntensity: 'Subtle' | 'Moderate' | 'Dynamic' | 'Intense';
  startState: string;
  endState: string;
  motionContinuity: string;
  chronologicalBeats: MotionBeat[];
}

export interface ImagePromptNodeData {
  promptKind: ImagePromptKind;
  targetTool: ImageToolTarget;
  customPromptOverride: string;
  negativePrompt: string;
  referenceInstructions: string;
}

export interface VideoPromptNodeData {
  targetTool: VideoToolTarget;
  customPromptOverride: string;
  negativeInstructions: string;
  continuityInstructions: string;
  durationSec: number;
}

export interface AudioNodeData {
  linkedSceneOrShot: string;
  dialogue: string;
  voiceOver: string;
  narration: string;
  characterVoice: string;
  backgroundMusic: string;
  soundEffects: string;
  ambientSound: string;
  audioAtmosphere: string;
  timing: string;
  emotionalTone: string;
}

export interface TransitionNodeData {
  fromSegment: string;
  toSegment: string;
  transitionType: TransitionType;
  durationSec: number;
  visualEffectDescription: string;
}

export interface BlueprintNodeData {
  productionNotes: string;
  exportFormatPreference: 'markdown' | 'json' | 'txt' | 'pdf';
  checklistReviewed: boolean;
}

export interface NoteNodeData {
  title: string;
  body: string;
  groupTag: string;
}

export type AnyNodeData =
  | IdeaNodeData
  | StoryNodeData
  | CharacterNodeData
  | EnvironmentNodeData
  | VisualStyleNodeData
  | SceneNodeData
  | ShotNodeData
  | MotionNodeData
  | ImagePromptNodeData
  | VideoPromptNodeData
  | AudioNodeData
  | TransitionNodeData
  | BlueprintNodeData
  | NoteNodeData;

export interface WorkflowNode<T extends AnyNodeData = AnyNodeData> {
  id: string;
  category: NodeCategory;
  label: string;
  position: { x: number; y: number };
  data: T;
  updatedAt: string;
  /** Optional reference image uploaded directly onto this node */
  imageUrl?: string;
  imageName?: string;
  /** Non-destructive notice listing source node labels that changed upstream */
  staleNotice?: string[];
  groupName?: string;
  /** Sequential storyboard panel ID containing this node on the canvas */
  panelId?: string;
}

export interface CanvasPanel {
  id: string;
  /** 1-based sequential order from beginning to end */
  order: number;
  title: string;
  summary?: string;
  position: { x: number; y: number };
  width: number;
  height: number;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  kind: ConnectionKind;
  label?: string;
}

export interface ProjectAsset {
  id: string;
  name: string;
  category: AssetCategory;
  dataUrl: string;
  notes: string;
  attachedNodeIds: string[];
  createdAt: string;
}

export type PromptLibraryCategory =
  | 'Character'
  | 'Environment'
  | 'Visual Style'
  | 'Storyboard'
  | 'Image Generation'
  | 'Video Generation'
  | 'Camera Movement'
  | 'Motion'
  | 'Audio';

export interface SavedPromptOverride {
  id: string;
  sourceNodeId: string;
  category: PromptLibraryCategory;
  title: string;
  platform: string;
  promptText: string;
  negativeText?: string;
  sceneRef?: string;
  updatedAt: string;
  isCustom?: boolean;
}

export interface VideoProject {
  id: string;
  title: string;
  category: VideoCategory;
  concept: string;
  targetPlatform: string;
  targetAudience: string;
  preferredVisualStyle: VisualStylePreset;
  estimatedDurationSec: number;
  aspectRatio: AspectRatio;
  language: string;
  complexity: ProductionComplexity;
  templateId?: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  panels?: CanvasPanel[];
  assets: ProjectAsset[];
  savedPrompts: SavedPromptOverride[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  category: VideoCategory;
  aspectRatio: AspectRatio;
  estimatedDurationSec: number;
  description: string;
  beginnerTip: string;
  isCustom?: boolean;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  panels?: CanvasPanel[];
}

export interface StudioSettings {
  defaultMode: ExperienceMode;
  autoSave: boolean;
  snapToGrid: boolean;
  showMiniMap: boolean;
  showEdgeLabels: boolean;
  defaultVideoPlatform: VideoToolTarget;
  defaultImagePlatform: ImageToolTarget;
}

export type AiAssistMode =
  | 'generate'
  | 'improve'
  | 'expand'
  | 'simplify'
  | 'analyze'
  | 'suggest'
  | 'check_consistency';

export interface AiProposedField {
  field: string;
  label: string;
  value: string;
}

export interface AiAssistSuggestion {
  headline: string;
  summary: string;
  tips: string[];
  alternatives: string[];
  proposedFields: AiProposedField[];
}
