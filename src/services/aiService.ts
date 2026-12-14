import type {
  ImageToolTarget,
  VideoProject,
  VideoToolTarget,
} from '../types/studio';
import {
  buildConceptPromptPayload,
  type GenerateConceptPromptsResult,
} from '../engine/conceptPromptPayload';

export async function generateConceptPrompts(params: {
  project: VideoProject;
  videoPlatform?: VideoToolTarget;
  imagePlatform?: ImageToolTarget;
  extraDirection?: string;
}): Promise<GenerateConceptPromptsResult> {
  const payload = buildConceptPromptPayload(params);

  const response = await fetch('/api/ai/generate-prompts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Failed to generate prompts (${response.status}).`);
  }

  return data as GenerateConceptPromptsResult;
}
