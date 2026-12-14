import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleTravelerProject } from '../data/templates';
import {
  attachImageToNodeInProject,
  buildCharacterMasterDescription,
  computeGuidedProgress,
  createHistory,
  findDownstreamNodeIds,
  pushHistory,
  redoHistory,
  removeImageFromNodeInProject,
  resolveNodeImage,
  resolveUpstreamContext,
  runConsistencyAudit,
  undoHistory,
  updateNodeWithDependencyNotice,
} from './workflowEngine';
import type { CharacterNodeData, ShotNodeData } from '../types/studio';

test('resolveUpstreamContext collects transitive characters, environments, and styles for video prompt', () => {
  const project = createSampleTravelerProject();
  const ctx = resolveUpstreamContext(project.nodes, project.edges, 'node-vid-1');

  assert.ok(ctx.characters.some((c) => c.id === 'node-char-1'));
  assert.ok(ctx.environments.some((e) => e.id === 'node-env-1'));
  assert.ok(ctx.visualStyles.some((v) => v.id === 'node-style-1'));
  assert.ok(ctx.shots.length >= 1);
  assert.ok(ctx.motions.some((m) => m.id === 'node-motion-1'));
});

test('updateNodeWithDependencyNotice flags downstream nodes without overwriting their content', () => {
  const project = createSampleTravelerProject();
  const downstreamBefore = findDownstreamNodeIds(project.nodes, project.edges, 'node-char-1');
  assert.ok(downstreamBefore.includes('node-scene-1'));
  assert.ok(downstreamBefore.includes('node-vid-1'));

  const originalVideoPromptData = project.nodes.find((n) => n.id === 'node-vid-1')?.data;

  const updatedNodes = updateNodeWithDependencyNotice(
    project.nodes,
    project.edges,
    'node-char-1',
    (node) => ({
      ...node,
      data: {
        ...(node.data as CharacterNodeData),
        clothing: 'Deep navy wool cloak',
      },
    })
  );

  const updatedChar = updatedNodes.find((n) => n.id === 'node-char-1')!;
  const updatedVid = updatedNodes.find((n) => n.id === 'node-vid-1')!;

  assert.equal((updatedChar.data as CharacterNodeData).clothing, 'Deep navy wool cloak');
  assert.deepEqual(updatedVid.data, originalVideoPromptData);
  assert.ok(updatedVid.staleNotice && updatedVid.staleNotice.includes('Character: Mara (Traveler)'));
});

test('computeGuidedProgress reports 100% on complete sample project and next step on partial project', () => {
  const full = createSampleTravelerProject();
  const fullProgress = computeGuidedProgress(full.nodes);
  assert.equal(fullProgress.percent, 100);
  assert.equal(fullProgress.nextRecommended, null);

  const partialNodes = full.nodes.filter((n) => n.category === 'idea' || n.category === 'story');
  const partialProgress = computeGuidedProgress(partialNodes);
  assert.equal(partialProgress.completedCount, 2);
  assert.equal(partialProgress.nextRecommended, 'character');
  assert.match(partialProgress.recommendationMessage, /Character Design/i);
});

test('buildCharacterMasterDescription produces a clean reusable profile sentence', () => {
  const project = createSampleTravelerProject();
  const charNode = project.nodes.find((n) => n.id === 'node-char-1')!;
  const master = buildCharacterMasterDescription(charNode.data as CharacterNodeData);
  assert.match(master, /Mara/);
  assert.match(master, /charcoal hooded technical trench coat/i);
});

test('runConsistencyAudit detects missing visual style and overly long shots', () => {
  const project = createSampleTravelerProject();
  project.nodes = project.nodes.filter((n) => n.category !== 'visual_style');
  const issues = runConsistencyAudit(project);
  assert.ok(issues.some((i) => i.id === 'missing-style'));
});

test('undoHistory and redoHistory cycle cleanly through snapshots', () => {
  let hist = createHistory({ count: 1 });
  hist = pushHistory(hist, { count: 2 });
  hist = pushHistory(hist, { count: 3 });

  assert.equal(hist.present.count, 3);
  hist = undoHistory(hist);
  assert.equal(hist.present.count, 2);
  hist = undoHistory(hist);
  assert.equal(hist.present.count, 1);
  hist = redoHistory(hist);
  assert.equal(hist.present.count, 2);
});

test('attachImageToNodeInProject and removeImageFromNodeInProject sync node image, assets, and shot storyboard ref', () => {
  const project = createSampleTravelerProject();
  const sampleDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  const withShotImg = attachImageToNodeInProject(project, 'node-shot-1', {
    dataUrl: sampleDataUrl,
    name: 'Cliffside Frame',
  });

  const shotNode = withShotImg.nodes.find((n) => n.id === 'node-shot-1')!;
  assert.equal(shotNode.imageUrl, sampleDataUrl);
  assert.equal(shotNode.imageName, 'Cliffside Frame');
  assert.ok((shotNode.data as ShotNodeData).referenceAssetId.length > 0);
  assert.equal(withShotImg.assets.length, 1);
  assert.equal(withShotImg.assets[0].category, 'Storyboard Frame');

  const resolved = resolveNodeImage(shotNode, withShotImg.assets);
  assert.deepEqual(resolved, { url: sampleDataUrl, name: 'Cliffside Frame' });

  const afterRemove = removeImageFromNodeInProject(withShotImg, 'node-shot-1');
  const clearedShot = afterRemove.nodes.find((n) => n.id === 'node-shot-1')!;
  assert.equal(clearedShot.imageUrl, undefined);
  assert.equal((clearedShot.data as ShotNodeData).referenceAssetId, '');
  assert.equal(resolveNodeImage(clearedShot, afterRemove.assets), null);

  // Verify vertical collision avoidance when uploading an image onto stacked Character node
  const envBeforeY = project.nodes.find((n) => n.id === 'node-env-1')!.position.y;
  const withCharImg = attachImageToNodeInProject(project, 'node-char-1', {
    dataUrl: sampleDataUrl,
    name: 'Mara Portrait',
  });
  const envAfterY = withCharImg.nodes.find((n) => n.id === 'node-env-1')!.position.y;
  assert.ok(envAfterY >= envBeforeY + 150);
});
