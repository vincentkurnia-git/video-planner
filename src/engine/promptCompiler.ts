import type {
  AudioNodeData,
  BlueprintNodeData,
  CharacterNodeData,
  EnvironmentNodeData,
  IdeaNodeData,
  ImagePromptNodeData,
  ImageToolTarget,
  MotionNodeData,
  PromptLibraryCategory,
  SceneNodeData,
  ShotNodeData,
  StoryNodeData,
  TransitionNodeData,
  VideoProject,
  VideoPromptNodeData,
  VideoToolTarget,
  VisualStyleNodeData,
  WorkflowNode,
} from '../types/studio';
import {
  buildCharacterMasterDescription,
  buildCharacterTurnaroundViews,
  buildEnvironmentMasterDescription,
  buildVisualStyleGuide,
  resolveUpstreamContext,
} from './workflowEngine';
import { formatPanelNumber, normalizePanelOrder } from './panelEngine';

export interface CompiledPromptEntry {
  id: string;
  sourceNodeId: string;
  category: PromptLibraryCategory;
  title: string;
  platform: string;
  sceneRef: string;
  promptText: string;
  negativeText?: string;
  referenceNotes?: string;
}

export function compileImagePrompt(
  project: VideoProject,
  node: WorkflowNode<ImagePromptNodeData>,
  toolOverride?: ImageToolTarget
): { prompt: string; negative: string; referenceNotes: string } {
  const tool = toolOverride ?? 'Generic';
  if (node.data.customPromptOverride?.trim()) {
    return {
      prompt: node.data.customPromptOverride.trim(),
      negative: node.data.negativePrompt || '',
      referenceNotes: node.data.referenceInstructions || '',
    };
  }

  const ctx = resolveUpstreamContext(project.nodes, project.edges, node.id);
  const char = ctx.characters[0]?.data;
  const env = ctx.environments[0]?.data;
  const style = ctx.visualStyles[0]?.data;
  const shot = ctx.shots[0]?.data;
  const scene = ctx.scenes[0]?.data;

  const segments: string[] = [];

  if (
    node.data.promptKind === 'Character reference' ||
    node.data.promptKind === 'Character expressions' ||
    node.data.promptKind === 'Character outfits'
  ) {
    if (char) {
      const views = buildCharacterTurnaroundViews(char);
      if (node.data.promptKind === 'Character expressions') {
        segments.push(views.expressions);
      } else if (node.data.promptKind === 'Character outfits') {
        segments.push(views.outfits);
      } else {
        segments.push(views.front);
      }
    } else {
      segments.push('Detailed character design reference sheet, full body and portrait.');
    }
  } else if (node.data.promptKind === 'Environment reference') {
    if (env) {
      segments.push(`Establishing environment concept frame: ${buildEnvironmentMasterDescription(env)}`);
    } else {
      segments.push('Atmospheric establishing environment reference frame.');
    }
  } else {
    // Storyboard frame / Scene composition / Lighting / Product
    if (shot) {
      segments.push(
        `${shot.cameraDistance}, ${shot.cameraAngle.toLowerCase()} angle. ${shot.shotDescription || shot.subject}.`
      );
      if (shot.composition) segments.push(`Composition: ${shot.composition}.`);
      if (shot.foreground || shot.background) {
        segments.push(
          [
            shot.foreground ? `Foreground: ${shot.foreground}` : '',
            shot.background ? `Background: ${shot.background}` : '',
          ]
            .filter(Boolean)
            .join('; ') + '.'
        );
      }
    } else if (scene) {
      segments.push(`${scene.sceneTitle}: ${scene.sceneDescription}`);
    }

    if (char) {
      segments.push(`Subject: ${buildCharacterMasterDescription(char)}`);
    }
    if (env) {
      segments.push(`Setting: ${buildEnvironmentMasterDescription(env)}`);
    }
  }

  if (style) {
    segments.push(`Visual Style: ${buildVisualStyleGuide(style)}`);
  }

  let body = segments.filter(Boolean).join(' ');

  if (tool === 'Midjourney') {
    const arFlag = `--ar ${project.aspectRatio}`;
    const noFlag = node.data.negativePrompt
      ? ` --no ${node.data.negativePrompt}`
      : '';
    body = `${body} ${arFlag} --style raw --v 6.1${noFlag}`.trim();
  } else if (tool === 'Flux') {
    body = `${body} Aspect ratio ${project.aspectRatio}, crisp optical detail, natural textures.`;
  } else if (tool === 'Ideogram') {
    body = `${body} Clean graphic clarity, balanced composition, aspect ratio ${project.aspectRatio}.`;
  } else {
    body = `${body} Aspect ratio: ${project.aspectRatio}.`.trim();
  }

  return {
    prompt: body,
    negative: node.data.negativePrompt || '',
    referenceNotes:
      node.data.referenceInstructions ||
      'Reuse attached Character and Environment reference images to preserve identity.',
  };
}

export function compileVideoPrompt(
  project: VideoProject,
  node: WorkflowNode<VideoPromptNodeData>,
  toolOverride?: VideoToolTarget
): { prompt: string; negative: string; continuity: string } {
  const tool = toolOverride ?? 'Generic';
  if (node.data.customPromptOverride?.trim() && !toolOverride) {
    return {
      prompt: node.data.customPromptOverride.trim(),
      negative: node.data.negativeInstructions || '',
      continuity: node.data.continuityInstructions || '',
    };
  }

  const ctx = resolveUpstreamContext(project.nodes, project.edges, node.id);
  const char = ctx.characters[0]?.data;
  const env = ctx.environments[0]?.data;
  const style = ctx.visualStyles[0]?.data;
  const shot = ctx.shots[0]?.data;
  const motion = ctx.motions[0]?.data;
  const scene = ctx.scenes[0]?.data;
  const audio = ctx.audios[0]?.data;

  const subject = char
    ? buildCharacterMasterDescription(char)
    : shot?.subject || 'Main subject in frame';
  const environment = env
    ? buildEnvironmentMasterDescription(env)
    : scene?.location || 'Cinematic setting';
  const mainAction =
    motion?.mainSubjectAction || shot?.motionDescription || scene?.sceneDescription || 'Subtle natural movement';
  const secondaryMotion = [
    motion?.secondaryActions,
    motion?.environmentalMovement,
    motion?.facialExpressions ? `Expression: ${motion.facialExpressions}` : '',
  ]
    .filter(Boolean)
    .join('; ');
  const cameraSpec = shot
    ? `${shot.cameraDistance}, ${shot.cameraAngle}, ${shot.cameraMovement} (${shot.lensCharacteristics || 'cinematic lens'})`
    : motion?.cameraMovement || 'Smooth cinematic tracking camera';
  const lightingMood = [
    shot?.lighting || env?.lighting,
    env?.atmosphere,
    style ? buildVisualStyleGuide(style) : '',
  ]
    .filter(Boolean)
    .join('. ');
  const duration = node.data.durationSec || shot?.durationSec || 5;
  const beatsText =
    motion?.chronologicalBeats && motion.chronologicalBeats.some((b) => b.action.trim())
      ? motion.chronologicalBeats
          .filter((b) => b.action.trim())
          .map((b) => `${b.timeRange}: ${b.action}`)
          .join(' -> ')
      : '';

  let compiled = '';

  switch (tool) {
    case 'Runway':
      // Runway Gen-3/Gen-4 works best with concise camera-first structured phrasing
      compiled = [
        `[${cameraSpec}]`,
        `Subject: ${subject}`,
        `Action: ${mainAction}${secondaryMotion ? `. Secondary motion: ${secondaryMotion}` : ''}.`,
        beatsText ? `Timing: ${beatsText}.` : '',
        `Environment: ${environment}`,
        `Look & Lighting: ${lightingMood}`,
        `Duration: ${duration}s | Aspect Ratio: ${project.aspectRatio}.`,
      ]
        .filter(Boolean)
        .join('\n');
      break;

    case 'Kling':
      // Kling responds strongly to explicit motion intensity, start->end states, and physics continuity
      compiled = [
        `${shot?.cameraDistance || 'Cinematic shot'} (${shot?.cameraAngle || 'Eye-level'}) with ${shot?.cameraMovement || 'smooth camera movement'}.`,
        `${subject} in ${environment}`,
        `Motion (${motion?.movementSpeed || 'Slow'} speed, ${motion?.motionIntensity || 'Moderate'} intensity): ${mainAction}.`,
        motion?.startState || motion?.endState
          ? `Trajectory: Starts with ${motion.startState || 'opening pose'}, ends with ${motion.endState || 'resolved framing'}.`
          : '',
        secondaryMotion ? `Ambient physics: ${secondaryMotion}.` : '',
        `Visual style: ${lightingMood}`,
        `Aspect ${project.aspectRatio}, ${duration} seconds.`,
      ]
        .filter(Boolean)
        .join(' ');
      break;

    case 'Veo':
      // Veo excels with flowing natural cinematographic prose + audio ambience cues
      compiled = [
        `A ${duration}-second ${project.aspectRatio} cinematic video shot in ${style?.stylePreset || 'cinematic'} style.`,
        `The camera captures a ${(shot?.cameraDistance || 'medium wide shot').toLowerCase()} from a ${(shot?.cameraAngle || 'eye-level').toLowerCase()} perspective using a ${(shot?.cameraMovement || 'slow tracking shot').toLowerCase()}.`,
        `${subject} ${mainAction}.`,
        secondaryMotion ? `In the surrounding scene, ${secondaryMotion}.` : '',
        `Setting: ${environment}`,
        `Lighting and optics: ${lightingMood}`,
        audio?.ambientSound || audio?.soundEffects
          ? `Audio atmosphere cue: ${[audio.ambientSound, audio.soundEffects].filter(Boolean).join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' ');
      break;

    case 'Sora':
      // Sora prefers richly detailed directorial scene description with temporal progression
      compiled = [
        `Scene (${project.aspectRatio}, ${duration}s): ${environment}`,
        `Foreground & Subject: ${subject}`,
        `Director's Beat Sheet: ${beatsText || mainAction}.`,
        secondaryMotion ? `Micro-details in motion: ${secondaryMotion}.` : '',
        `Cinematography: ${cameraSpec}. ${shot?.composition ? `Composition: ${shot.composition}.` : ''}`,
        `Aesthetic: ${lightingMood}`,
      ]
        .filter(Boolean)
        .join('\n');
      break;

    case 'Higgsfield':
      // Higgsfield emphasizes camera choreography presets & expressive subject movement
      compiled = [
        `CAMERA MOVE: ${shot?.cameraMovement || motion?.cameraMovement || 'Slow Dolly In'} | FRAMING: ${shot?.cameraDistance || 'Medium Shot'} (${shot?.cameraAngle || 'Eye-level'})`,
        `SUBJECT: ${subject}`,
        `PERFORMANCE & MOTION: ${mainAction}${motion?.facialExpressions ? ` | Facial expression: ${motion.facialExpressions}` : ''}`,
        beatsText ? `KEYFRAME BEATS: ${beatsText}` : '',
        `WORLD & LIGHT: ${environment} ${lightingMood}`,
        `CLIP SPEC: ${duration}s, ${project.aspectRatio}`,
      ]
        .filter(Boolean)
        .join('\n');
      break;

    case 'Generic':
    default:
      compiled = [
        `Main Subject: ${subject}`,
        `Environment: ${environment}`,
        `Main Action: ${mainAction}`,
        secondaryMotion ? `Secondary Motion: ${secondaryMotion}` : '',
        beatsText ? `Chronological Motion: ${beatsText}` : '',
        `Camera: ${cameraSpec}`,
        shot?.composition ? `Composition: ${shot.composition}` : '',
        `Lighting & Style: ${lightingMood}`,
        `Duration & Ratio: ${duration}s (${project.aspectRatio})`,
      ]
        .filter(Boolean)
        .join('\n');
      break;
  }

  return {
    prompt: compiled,
    negative:
      node.data.negativeInstructions ||
      'Avoid warping faces, sudden lighting shifts, unnatural physics, or jittery camera motion.',
    continuity:
      node.data.continuityInstructions ||
      motion?.motionContinuity ||
      'Use the matching Storyboard Image Prompt output as the starting keyframe for visual consistency.',
  };
}

/**
 * Generates the unified Prompt Library collection directly from the live project graph,
 * merged with any user edits/custom prompts stored in project.savedPrompts.
 */
export function buildProjectPromptLibrary(
  project: VideoProject,
  videoPlatform: VideoToolTarget = 'Generic',
  imagePlatform: ImageToolTarget = 'Generic'
): CompiledPromptEntry[] {
  const entries: CompiledPromptEntry[] = [];
  const overrideMap = new Map(project.savedPrompts.map((p) => [p.id, p]));
  const imageLabel = imagePlatform === 'Generic' ? 'Image Prompt' : imagePlatform;
  const videoLabel = videoPlatform === 'Generic' ? 'Video Prompt' : videoPlatform;

  // 0. AI-generated prompts from the concept (shown first so users see fresh AI results immediately)
  for (const aiItem of project.savedPrompts.filter(
    (p) => p.isCustom && p.id.startsWith('ai-concept-prompt-')
  )) {
    entries.push({
      id: aiItem.id,
      sourceNodeId: aiItem.sourceNodeId,
      category: aiItem.category,
      title: aiItem.title,
      platform: aiItem.platform,
      sceneRef: aiItem.sceneRef || 'AI Generated from Concept',
      promptText: aiItem.promptText,
      negativeText: aiItem.negativeText,
    });
  }

  // 1. Character reference prompts
  for (const node of project.nodes.filter((n) => n.category === 'character') as WorkflowNode<CharacterNodeData>[]) {
    const views = buildCharacterTurnaroundViews(node.data);
    const id = `char-ref-${node.id}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Character',
      title: `${node.data.characterName || node.label} — Master Character Reference`,
      platform: override?.platform ?? imageLabel,
      sceneRef: 'Reusable Character Profile',
      promptText:
        override?.promptText ??
        (imagePlatform === 'Midjourney'
          ? `${views.front} --ar 3:4`
          : `${views.front} Aspect ratio: 3:4.`),
      referenceNotes: node.data.consistencyNotes,
    });
  }

  // 2. Environment reference prompts
  for (const node of project.nodes.filter((n) => n.category === 'environment') as WorkflowNode<EnvironmentNodeData>[]) {
    const id = `env-ref-${node.id}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Environment',
      title: `${node.data.environmentName || node.label} — Establishing World Reference`,
      platform: override?.platform ?? imageLabel,
      sceneRef: 'Reusable Environment Profile',
      promptText:
        override?.promptText ??
        (imagePlatform === 'Midjourney'
          ? `Wide cinematic environment concept art of ${buildEnvironmentMasterDescription(node.data)} --ar ${project.aspectRatio}`
          : `Wide cinematic environment concept art of ${buildEnvironmentMasterDescription(node.data)} Aspect ratio: ${project.aspectRatio}.`),
    });
  }

  // 3. Visual Style prompts
  for (const node of project.nodes.filter((n) => n.category === 'visual_style') as WorkflowNode<VisualStyleNodeData>[]) {
    const id = `style-ref-${node.id}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Visual Style',
      title: `${node.label} — Global Art Direction Suffix`,
      platform: override?.platform ?? 'Image & Video',
      sceneRef: 'Project-Wide Style Guide',
      promptText: override?.promptText ?? buildVisualStyleGuide(node.data),
    });
  }

  // 4. Image Prompt nodes
  for (const node of project.nodes.filter((n) => n.category === 'image_prompt') as WorkflowNode<ImagePromptNodeData>[]) {
    const compiled = compileImagePrompt(project, node, imagePlatform);
    const id = `img-node-${node.id}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: node.data.promptKind === 'Storyboard frame' ? 'Storyboard' : 'Image Generation',
      title: `${node.label} (${node.data.promptKind})`,
      platform: override?.platform ?? imageLabel,
      sceneRef: node.label,
      promptText: override?.promptText ?? compiled.prompt,
      negativeText: override?.negativeText ?? compiled.negative,
      referenceNotes: compiled.referenceNotes,
    });
  }

  // 5. Video Prompt nodes
  for (const node of project.nodes.filter((n) => n.category === 'video_prompt') as WorkflowNode<VideoPromptNodeData>[]) {
    const compiled = compileVideoPrompt(project, node, videoPlatform);
    const id = `vid-node-${node.id}-${videoPlatform}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Video Generation',
      title: videoPlatform === 'Generic' ? node.label : `${node.label} — ${videoPlatform}`,
      platform: videoLabel,
      sceneRef: node.label,
      promptText: override?.promptText ?? compiled.prompt,
      negativeText: override?.negativeText ?? compiled.negative,
      referenceNotes: compiled.continuity,
    });
  }

  // 6. Camera & Motion directives from Shot / Motion nodes
  for (const node of project.nodes.filter((n) => n.category === 'shot') as WorkflowNode<ShotNodeData>[]) {
    const id = `cam-shot-${node.id}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Camera Movement',
      title: `Shot ${node.data.shotNumber} — Camera Direction`,
      platform: 'Camera Control',
      sceneRef: node.data.parentSceneLabel || 'Scene',
      promptText:
        override?.promptText ??
        `${node.data.cameraDistance}, ${node.data.cameraAngle}, ${node.data.cameraMovement}. Lens: ${node.data.lensCharacteristics || '35mm'}. Composition: ${node.data.composition || 'Balanced cinematic framing'}. Duration: ${node.data.durationSec}s.`,
    });
  }

  for (const node of project.nodes.filter((n) => n.category === 'motion') as WorkflowNode<MotionNodeData>[]) {
    const id = `motion-node-${node.id}`;
    const override = overrideMap.get(id);
    const beats = (node.data.chronologicalBeats || [])
      .filter((b) => b.action.trim())
      .map((b) => `${b.timeRange}: ${b.action}`)
      .join('\n');
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Motion',
      title: `${node.label} — Action & Timing Sheet`,
      platform: 'Motion Cue',
      sceneRef: node.label,
      promptText:
        override?.promptText ??
        [
          node.data.mainSubjectAction ? `Main action: ${node.data.mainSubjectAction}` : '',
          node.data.secondaryActions ? `Secondary motion: ${node.data.secondaryActions}` : '',
          beats ? `Timeline:\n${beats}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
    });
  }

  // 7. Audio direction prompts
  for (const node of project.nodes.filter((n) => n.category === 'audio') as WorkflowNode<AudioNodeData>[]) {
    const id = `audio-node-${node.id}`;
    const override = overrideMap.get(id);
    entries.push({
      id,
      sourceNodeId: node.id,
      category: 'Audio',
      title: `${node.label} — Sound & Music Direction`,
      platform: 'Audio / Voice / SFX',
      sceneRef: node.data.linkedSceneOrShot || 'Project Audio',
      promptText:
        override?.promptText ??
        [
          node.data.voiceOver ? `Voice-over: "${node.data.voiceOver}"` : '',
          node.data.dialogue ? `Dialogue: "${node.data.dialogue}"` : '',
          node.data.backgroundMusic ? `Music: ${node.data.backgroundMusic}` : '',
          node.data.soundEffects ? `SFX: ${node.data.soundEffects}` : '',
          node.data.ambientSound ? `Ambience: ${node.data.ambientSound}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
    });
  }

  // 8. Manual custom standalone prompts added by the user
  for (const custom of project.savedPrompts.filter(
    (p) => p.isCustom && !p.id.startsWith('ai-concept-prompt-')
  )) {
    entries.push({
      id: custom.id,
      sourceNodeId: custom.sourceNodeId,
      category: custom.category,
      title: custom.title,
      platform: custom.platform,
      sceneRef: custom.sceneRef || 'Custom Prompt',
      promptText: custom.promptText,
      negativeText: custom.negativeText,
    });
  }

  return entries;
}

export interface CompiledBlueprintSection {
  number: number;
  title: string;
  content: string;
}

/**
 * Compiles all 15 sections of the Final Production Blueprint directly from the project graph.
 */
export function compileFinalBlueprint(
  project: VideoProject,
  videoPlatform: VideoToolTarget = 'Generic',
  imagePlatform: ImageToolTarget = 'Generic'
): CompiledBlueprintSection[] {
  const ideas = project.nodes.filter((n) => n.category === 'idea') as WorkflowNode<IdeaNodeData>[];
  const stories = project.nodes.filter((n) => n.category === 'story') as WorkflowNode<StoryNodeData>[];
  const characters = project.nodes.filter((n) => n.category === 'character') as WorkflowNode<CharacterNodeData>[];
  const environments = project.nodes.filter((n) => n.category === 'environment') as WorkflowNode<EnvironmentNodeData>[];
  const styles = project.nodes.filter((n) => n.category === 'visual_style') as WorkflowNode<VisualStyleNodeData>[];
  const scenes = (project.nodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[]).sort(
    (a, b) => a.data.sceneNumber - b.data.sceneNumber
  );
  const shots = (project.nodes.filter((n) => n.category === 'shot') as WorkflowNode<ShotNodeData>[]).sort(
    (a, b) => a.data.shotNumber.localeCompare(b.data.shotNumber, undefined, { numeric: true })
  );
  const motions = project.nodes.filter((n) => n.category === 'motion') as WorkflowNode<MotionNodeData>[];
  const imagePrompts = project.nodes.filter((n) => n.category === 'image_prompt') as WorkflowNode<ImagePromptNodeData>[];
  const videoPrompts = project.nodes.filter((n) => n.category === 'video_prompt') as WorkflowNode<VideoPromptNodeData>[];
  const audios = project.nodes.filter((n) => n.category === 'audio') as WorkflowNode<AudioNodeData>[];
  const transitions = project.nodes.filter((n) => n.category === 'transition') as WorkflowNode<TransitionNodeData>[];
  const blueprints = project.nodes.filter((n) => n.category === 'blueprint') as WorkflowNode<BlueprintNodeData>[];

  return [
    {
      number: 1,
      title: 'Project Overview',
      content: [
        `Title: ${project.title}`,
        `Category: ${project.category}`,
        `Target Platform: ${project.targetPlatform}`,
        `Aspect Ratio: ${project.aspectRatio}`,
        `Estimated Duration: ${project.estimatedDurationSec} seconds`,
        `Target Audience: ${project.targetAudience || 'General viewers'}`,
        `Visual Style Direction: ${project.preferredVisualStyle}`,
        `Language: ${project.language}`,
        `Workflow Nodes: ${project.nodes.length} | Connections: ${project.edges.length}`,
      ].join('\n'),
    },
    {
      number: 2,
      title: 'Creative Concept',
      content:
        ideas.length > 0
          ? ideas
              .map((n) =>
                [
                  `Concept: ${n.data.mainConcept || project.concept}`,
                  `Objective: ${n.data.videoObjective}`,
                  `Core Message: ${n.data.coreMessage}`,
                  `Genre & Mood: ${[n.data.genre, n.data.mood].filter(Boolean).join(' / ')}`,
                  `Creative Direction: ${n.data.creativeDirection}`,
                  n.data.inspiration ? `Inspiration: ${n.data.inspiration}` : '',
                ]
                  .filter(Boolean)
                  .join('\n')
              )
              .join('\n\n')
          : project.concept || 'No concept node defined yet.',
    },
    {
      number: 3,
      title: 'Story Synopsis',
      content:
        stories.length > 0
          ? stories
              .map((n) =>
                [
                  `Title: ${n.data.storyTitle || project.title}`,
                  `Structure: ${n.data.narrativeStructure}`,
                  `Logline: ${n.data.logline}`,
                  `Synopsis: ${n.data.synopsis}`,
                  `Beginning: ${n.data.beginning}`,
                  `Conflict / Turn: ${n.data.conflict}`,
                  `Climax: ${n.data.climax}`,
                  `Ending: ${n.data.ending}`,
                  `Emotional Experience: ${n.data.mainEmotionalExperience}`,
                ]
                  .filter(Boolean)
                  .join('\n')
              )
              .join('\n\n')
          : 'No story development node defined yet.',
    },
    {
      number: 4,
      title: 'Character Descriptions',
      content:
        characters.length > 0
          ? characters
              .map(
                (n, idx) =>
                  `Character ${idx + 1}: ${n.data.characterName} (${n.data.characterRole})\n` +
                  `Master Description: ${buildCharacterMasterDescription(n.data)}\n` +
                  `Consistency Rule: ${n.data.consistencyNotes}\n` +
                  `Expressions: ${n.data.expressionVariations}\n` +
                  `Outfits: ${n.data.outfitVariations}`
              )
              .join('\n\n')
          : 'No characters defined.',
    },
    {
      number: 5,
      title: 'Environment Descriptions',
      content:
        environments.length > 0
          ? environments
              .map(
                (n, idx) =>
                  `Location ${idx + 1}: ${n.data.environmentName}\n` +
                  `Master Description: ${buildEnvironmentMasterDescription(n.data)}`
              )
              .join('\n\n')
          : 'No environments defined.',
    },
    {
      number: 6,
      title: 'Visual Style Guide',
      content:
        styles.length > 0
          ? styles.map((n) => `${n.label}\n${buildVisualStyleGuide(n.data)}`).join('\n\n')
          : `Preferred style: ${project.preferredVisualStyle}`,
    },
    {
      number: 7,
      title: 'Scene Breakdown',
      content:
        scenes.length > 0
          ? scenes
              .map(
                (s) =>
                  `Scene ${s.data.sceneNumber}: ${s.data.sceneTitle} (${s.data.estimatedDurationSec}s)\n` +
                  `Description: ${s.data.sceneDescription}\n` +
                  `Location: ${s.data.location || 'Connected environment'} | Time: ${s.data.timeOfDay || 'Specified in world'}\n` +
                  `Purpose: ${s.data.narrativePurpose || s.data.emotionalPurpose}`
              )
              .join('\n\n')
          : 'No scenes planned yet.',
    },
    {
      number: 8,
      title: 'Shot List',
      content:
        shots.length > 0
          ? shots
              .map(
                (sh) =>
                  `Shot ${sh.data.shotNumber} (${sh.data.parentSceneLabel}, ${sh.data.durationSec}s)\n` +
                  `${sh.data.cameraDistance} | ${sh.data.cameraAngle} | ${sh.data.cameraMovement} | ${sh.data.lensCharacteristics}\n` +
                  `Subject & Framing: ${sh.data.shotDescription}\n` +
                  `Motion: ${sh.data.motionDescription}`
              )
              .join('\n\n')
          : 'No shots planned yet.',
    },
    {
      number: 9,
      title: 'Storyboard Descriptions',
      content: (() => {
        const orderedPanels = normalizePanelOrder(project.panels ?? []);
        const parts: string[] = [];
        if (orderedPanels.length > 0) {
          parts.push(
            orderedPanels
              .map((panel) => {
                const members = project.nodes.filter((n) => n.panelId === panel.id);
                const memberList =
                  members.length > 0
                    ? members.map((m) => m.label).join(', ')
                    : 'No grouped nodes yet';
                return (
                  `Panel ${formatPanelNumber(panel.order)} — ${panel.title}` +
                  (panel.summary ? `\n  Beat: ${panel.summary}` : '') +
                  `\n  Grouped Nodes: ${memberList}`
                );
              })
              .join('\n\n')
          );
        }
        if (shots.length > 0) {
          parts.push(
            shots
              .map(
                (sh, i) =>
                  `Frame ${i + 1} [Shot ${sh.data.shotNumber} — ${sh.data.durationSec}s]: ${sh.data.shotDescription} ` +
                  `Foreground: ${sh.data.foreground || 'Clean frame'}. Background: ${sh.data.background || 'Environment context'}. ` +
                  `Lighting: ${sh.data.lighting || 'Style default'}.`
              )
              .join('\n\n')
          );
        }
        return parts.length > 0
          ? parts.join('\n\n')
          : 'Add sequential panels or shots to generate storyboard frames.';
      })(),
    },
    {
      number: 10,
      title:
        imagePlatform === 'Generic'
          ? 'Image Generation Prompts'
          : `Image Generation Prompts (${imagePlatform})`,
      content:
        imagePrompts.length > 0
          ? imagePrompts
              .map((ip) => {
                const res = compileImagePrompt(project, ip, imagePlatform);
                return `[${ip.label} — ${ip.data.promptKind}]\nPrompt: ${res.prompt}\nNegative: ${res.negative}`;
              })
              .join('\n\n')
          : 'No Image Generation Prompt nodes added yet.',
    },
    {
      number: 11,
      title:
        videoPlatform === 'Generic'
          ? 'Video Generation Prompts'
          : `Video Generation Prompts (${videoPlatform})`,
      content:
        videoPrompts.length > 0
          ? videoPrompts
              .map((vp) => {
                const res = compileVideoPrompt(project, vp, videoPlatform);
                const heading =
                  videoPlatform === 'Generic'
                    ? `[${vp.label}]`
                    : `[${vp.label} — ${videoPlatform}]`;
                return `${heading}\n${res.prompt}\nNegative: ${res.negative}\nContinuity: ${res.continuity}`;
              })
              .join('\n\n')
          : 'No Video Generation Prompt nodes added yet.',
    },
    {
      number: 12,
      title: 'Motion Instructions',
      content:
        motions.length > 0
          ? motions
              .map((m) => {
                const beats = (m.data.chronologicalBeats || [])
                  .filter((b) => b.action.trim())
                  .map((b) => `  • ${b.timeRange}: ${b.action}`)
                  .join('\n');
                return (
                  `${m.label} (${m.data.movementSpeed} speed, ${m.data.motionIntensity} intensity)\n` +
                  `Main Action: ${m.data.mainSubjectAction}\n` +
                  `Secondary Actions: ${m.data.secondaryActions}\n` +
                  (beats ? `Chronological Beats:\n${beats}` : '')
                );
              })
              .join('\n\n')
          : 'No Motion Design nodes added yet.',
    },
    {
      number: 13,
      title: 'Audio Instructions',
      content:
        audios.length > 0
          ? audios
              .map(
                (a) =>
                  `${a.label} (${a.data.linkedSceneOrShot})\n` +
                  [
                    a.data.voiceOver ? `Voice-over: ${a.data.voiceOver}` : '',
                    a.data.dialogue ? `Dialogue: ${a.data.dialogue}` : '',
                    a.data.backgroundMusic ? `Music: ${a.data.backgroundMusic}` : '',
                    a.data.soundEffects ? `SFX: ${a.data.soundEffects}` : '',
                    a.data.ambientSound ? `Ambience: ${a.data.ambientSound}` : '',
                    a.data.emotionalTone ? `Tone: ${a.data.emotionalTone}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n')
              )
              .join('\n\n')
          : 'No Audio / Sound Design nodes added yet.',
    },
    {
      number: 14,
      title: 'Transition Instructions',
      content:
        transitions.length > 0
          ? transitions
              .map(
                (t) =>
                  `${t.data.fromSegment} -> ${t.data.toSegment}: ${t.data.transitionType} (${t.data.durationSec}s)\n` +
                  `${t.data.visualEffectDescription || 'Clean editorial transition.'}`
              )
              .join('\n\n')
          : 'Standard straight cuts between shots.',
    },
    {
      number: 15,
      title: 'Production Notes',
      content:
        blueprints.map((b) => b.data.productionNotes).filter(Boolean).join('\n\n') ||
        'Generate Character and Environment reference images first, then generate each 4–6 second video clip individually using the matching keyframe image for best continuity.',
    },
  ];
}

export function exportBlueprintToMarkdown(
  project: VideoProject,
  videoPlatform: VideoToolTarget = 'Generic',
  imagePlatform: ImageToolTarget = 'Generic'
): string {
  const sections = compileFinalBlueprint(project, videoPlatform, imagePlatform);
  const lines = [
    `# ${project.title} — AI Video Production Blueprint`,
    '',
    `> Prepared with AI Video Workflow Studio · ${project.category} · ${project.aspectRatio} · ${project.estimatedDurationSec}s`,
    '',
  ];
  for (const section of sections) {
    lines.push(`## ${String(section.number).padStart(2, '0')}. ${section.title}`);
    lines.push('');
    lines.push(section.content);
    lines.push('');
  }
  return lines.join('\n');
}

export function exportBlueprintToText(
  project: VideoProject,
  videoPlatform: VideoToolTarget = 'Generic',
  imagePlatform: ImageToolTarget = 'Generic'
): string {
  const sections = compileFinalBlueprint(project, videoPlatform, imagePlatform);
  const divider = '='.repeat(68);
  const lines = [
    divider,
    `${project.title.toUpperCase()} — AI VIDEO PRODUCTION BLUEPRINT`,
    `${project.category} | ${project.aspectRatio} | ${project.estimatedDurationSec}s`,
    divider,
    '',
  ];
  for (const section of sections) {
    lines.push(`${String(section.number).padStart(2, '0')}. ${section.title.toUpperCase()}`);
    lines.push('-'.repeat(40));
    lines.push(section.content);
    lines.push('');
  }
  return lines.join('\n');
}

export function exportProjectToJson(project: VideoProject): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      schemaVersion: '1.0',
      project,
      compiledBlueprint: compileFinalBlueprint(project),
    },
    null,
    2
  );
}
