import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleTravelerProject } from '../data/templates';
import {
  buildProjectPromptLibrary,
  compileFinalBlueprint,
  compileImagePrompt,
  compileVideoPrompt,
  exportBlueprintToMarkdown,
  exportBlueprintToText,
  exportProjectToJson,
} from './promptCompiler';
import type { ImagePromptNodeData, VideoPromptNodeData, WorkflowNode } from '../types/studio';

test('compileImagePrompt adapts format for Midjourney vs Flux with connected character & style', () => {
  const project = createSampleTravelerProject();
  const imgNode = project.nodes.find((n) => n.id === 'node-img-1') as WorkflowNode<ImagePromptNodeData>;

  const mj = compileImagePrompt(project, imgNode, 'Midjourney');
  assert.match(mj.prompt, /--ar 9:16/);
  assert.match(mj.prompt, /Mara/);
  assert.match(mj.prompt, /--no /);

  const flux = compileImagePrompt(project, imgNode, 'Flux');
  assert.doesNotMatch(flux.prompt, /--ar 9:16/);
  assert.match(flux.prompt, /Aspect ratio 9:16/);
});

test('compileVideoPrompt formats distinctively for Runway, Kling, Veo, Sora, and Higgsfield', () => {
  const project = createSampleTravelerProject();
  const vidNode = project.nodes.find((n) => n.id === 'node-vid-1') as WorkflowNode<VideoPromptNodeData>;

  const runway = compileVideoPrompt(project, vidNode, 'Runway');
  const kling = compileVideoPrompt(project, vidNode, 'Kling');
  const veo = compileVideoPrompt(project, vidNode, 'Veo');
  const sora = compileVideoPrompt(project, vidNode, 'Sora');
  const higgs = compileVideoPrompt(project, vidNode, 'Higgsfield');

  assert.match(runway.prompt, /Subject:/);
  assert.match(kling.prompt, /Trajectory:/);
  assert.match(veo.prompt, /cinematic video shot/i);
  assert.match(sora.prompt, /Director's Beat Sheet:/);
  assert.match(higgs.prompt, /CAMERA MOVE:/);
});

test('compileFinalBlueprint generates all 15 ordered sections and exports to Markdown, TXT, and JSON', () => {
  const project = createSampleTravelerProject();
  const sections = compileFinalBlueprint(project);
  assert.equal(sections.length, 15);
  assert.equal(sections[0].title, 'Project Overview');
  assert.equal(sections[14].title, 'Production Notes');

  const md = exportBlueprintToMarkdown(project);
  assert.match(md, /# A Lonely Traveler Discovers a Futuristic City/);
  assert.match(md, /## 04\. Character Descriptions/);
  assert.match(md, /## 11\. Video Generation Prompts/);

  const txt = exportBlueprintToText(project);
  assert.match(txt, /01\. PROJECT OVERVIEW/);

  const json = JSON.parse(exportProjectToJson(project));
  assert.equal(json.project.id, project.id);
  assert.equal(json.compiledBlueprint.length, 15);
});

test('buildProjectPromptLibrary defaults to general platform-agnostic Image and Video prompts', () => {
  const project = createSampleTravelerProject();
  const lib = buildProjectPromptLibrary(project);
  const categories = new Set(lib.map((item) => item.category));

  assert.ok(categories.has('Character'));
  assert.ok(categories.has('Environment'));
  assert.ok(categories.has('Visual Style'));
  assert.ok(categories.has('Video Generation'));
  assert.ok(categories.has('Camera Movement'));
  assert.ok(categories.has('Motion'));
  assert.ok(categories.has('Audio'));

  const charEntry = lib.find((item) => item.category === 'Character');
  const videoEntry = lib.find((item) => item.category === 'Video Generation');
  assert.equal(charEntry?.platform, 'Image Prompt');
  assert.doesNotMatch(charEntry?.promptText || '', /--ar|--v|--style/);
  assert.equal(videoEntry?.platform, 'Video Prompt');
  assert.doesNotMatch(videoEntry?.title || '', /Runway|Midjourney|Kling|Veo|Sora/);
});
