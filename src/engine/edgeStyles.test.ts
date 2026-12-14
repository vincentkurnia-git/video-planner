import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONNECTOR_LEGEND_ROLES,
  EDGE_ROLE_SPECS,
  resolveEdgeRole,
  resolveEdgeVisualSpec,
} from './edgeStyles';

test('sequence flow uses solid line and is the only role with an arrow endpoint', () => {
  const spec = resolveEdgeVisualSpec('flow', 'idea', 'story');
  assert.equal(spec.role, 'sequence');
  assert.equal(spec.endpoint, 'arrow');
  assert.equal(spec.strokeDasharray, undefined);
  assert.equal(spec.pathStyle, 'smoothstep');

  const rolesWithArrows = CONNECTOR_LEGEND_ROLES.filter(
    (role) => EDGE_ROLE_SPECS[role].endpoint === 'arrow'
  );
  assert.deepEqual(rolesWithArrows, ['sequence']);
});

test('character, environment, and keyframe links resolve to dashed bezier with dot endpoint', () => {
  const charScene = resolveEdgeVisualSpec('reference', 'character', 'scene');
  assert.equal(charScene.role, 'reference');
  assert.equal(charScene.endpoint, 'dot');
  assert.equal(charScene.pathStyle, 'bezier');
  assert.ok(charScene.strokeDasharray);

  const envShot = resolveEdgeVisualSpec('flow', 'environment', 'shot');
  assert.equal(envShot.role, 'reference');
  assert.equal(envShot.endpoint, 'dot');

  const keyframe = resolveEdgeVisualSpec('flow', 'image_prompt', 'video_prompt');
  assert.equal(keyframe.role, 'reference');
  assert.equal(keyframe.endpoint, 'dot');
});

test('visual style outgoing links resolve to dash-dot amber bezier with diamond endpoint', () => {
  const styleScene = resolveEdgeVisualSpec('flow', 'visual_style', 'scene');
  assert.equal(styleScene.role, 'style');
  assert.equal(styleScene.endpoint, 'diamond');
  assert.equal(styleScene.pathStyle, 'bezier');
  assert.equal(styleScene.strokeDasharray, '9 4 2 4');
});

test('audio and transition links resolve to dotted bezier with hollow ring endpoint', () => {
  const toAudio = resolveEdgeVisualSpec('flow', 'video_prompt', 'audio');
  assert.equal(toAudio.role, 'atmosphere');
  assert.equal(toAudio.endpoint, 'ring');
  assert.equal(toAudio.pathStyle, 'bezier');

  const toTransition = resolveEdgeVisualSpec('flow', 'video_prompt', 'transition');
  assert.equal(toTransition.role, 'atmosphere');
  assert.equal(toTransition.endpoint, 'ring');
});

test('blueprint dependency links resolve to output role with perpendicular bar endpoint', () => {
  const toBlueprint = resolveEdgeVisualSpec('dependency', 'audio', 'blueprint');
  assert.equal(toBlueprint.role, 'output');
  assert.equal(toBlueprint.endpoint, 'bar');
  assert.equal(toBlueprint.pathStyle, 'smoothstep');

  const fallbackDep = resolveEdgeVisualSpec('dependency');
  assert.equal(fallbackDep.role, 'output');
  assert.equal(fallbackDep.endpoint, 'bar');
});

test('note links resolve to straight tether with no endpoint marker', () => {
  const noteToScene = resolveEdgeVisualSpec('flow', 'note', 'scene');
  assert.equal(noteToScene.role, 'note');
  assert.equal(noteToScene.endpoint, 'none');
  assert.equal(noteToScene.pathStyle, 'straight');

  const sceneToNote = resolveEdgeVisualSpec('flow', 'scene', 'note');
  assert.equal(sceneToNote.role, 'note');
  assert.equal(sceneToNote.endpoint, 'none');
});

test('fallback role resolution works when node categories are omitted', () => {
  assert.equal(resolveEdgeRole('flow'), 'sequence');
  assert.equal(resolveEdgeRole('reference'), 'reference');
  assert.equal(resolveEdgeRole('dependency'), 'output');
});
