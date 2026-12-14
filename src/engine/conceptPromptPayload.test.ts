import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleTravelerProject } from '../data/templates';
import { attachImageToNodeInProject } from './workflowEngine';
import {
  buildConceptPromptPayload,
  mapGeneratedPromptsToSavedItems,
  parseImageDataUrl,
} from './conceptPromptPayload';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('parseImageDataUrl extracts valid mimeType and base64 data and rejects invalid URLs', () => {
  const ok = parseImageDataUrl(SAMPLE_PNG);
  assert.ok(ok);
  assert.equal(ok.mimeType, 'image/png');
  assert.ok(ok.base64Data.length > 10);

  const jpgNormalized = parseImageDataUrl('data:image/jpg;base64,AAAA');
  assert.equal(jpgNormalized?.mimeType, 'image/jpeg');

  assert.equal(parseImageDataUrl('https://example.com/test.png'), null);
  assert.equal(parseImageDataUrl('data:text/plain;base64,AAAA'), null);
});

test('buildConceptPromptPayload collects all concept nodes, edges, and uploaded node images', () => {
  const base = createSampleTravelerProject();
  const withImg = attachImageToNodeInProject(base, 'node-char-1', {
    dataUrl: SAMPLE_PNG,
    name: 'Mara Ref',
  });

  const payload = buildConceptPromptPayload({
    project: withImg,
    videoPlatform: 'Veo',
    imagePlatform: 'Flux',
    extraDirection: 'Keep rain reflections crisp',
  });

  assert.equal(payload.videoPlatform, 'Veo');
  assert.equal(payload.imagePlatform, 'Flux');
  assert.equal(payload.nodes.length, withImg.nodes.length);
  assert.equal(payload.edges.length, withImg.edges.length);
  assert.equal(payload.images.length, 1);
  assert.equal(payload.images[0].mimeType, 'image/png');
  assert.equal(payload.nodes.find((n) => n.id === 'node-char-1')?.hasImage, true);
});

test('mapGeneratedPromptsToSavedItems converts AI prompt items into storable project overrides', () => {
  const saved = mapGeneratedPromptsToSavedItems([
    {
      title: 'Opening Shot Prompt',
      category: 'Video Generation',
      platform: 'Veo',
      sceneRef: 'Shot 1.1',
      promptText: 'Wide tracking shot of a lonely traveler in rain.',
      negativeText: 'blurry, jitter',
    },
  ]);

  assert.equal(saved.length, 1);
  assert.equal(saved[0].isCustom, true);
  assert.equal(saved[0].platform, 'Veo');
  assert.equal(saved[0].title, 'Opening Shot Prompt');
});

test('buildConceptPromptPayload serializes ordered storyboard panels and grouped nodeIds', () => {
  const base = createSampleTravelerProject();
  const withPanels = {
    ...base,
    panels: [
      {
        id: 'p-end',
        order: 2,
        title: 'Ending Payoff',
        summary: 'Final reveal',
        position: { x: 740, y: 60 },
        width: 620,
        height: 460,
      },
      {
        id: 'p-start',
        order: 1,
        title: 'Opening Hook',
        summary: 'Rainy street setup',
        position: { x: 60, y: 60 },
        width: 620,
        height: 460,
      },
    ],
    nodes: base.nodes.map((n, i) => ({
      ...n,
      panelId: i === 0 ? 'p-start' : i === 1 ? 'p-end' : undefined,
    })),
  };

  const payload = buildConceptPromptPayload({
    project: withPanels,
    videoPlatform: 'Runway',
    imagePlatform: 'Midjourney',
  });

  assert.equal(payload.panels.length, 2);
  assert.equal(payload.panels[0].title, 'Opening Hook');
  assert.equal(payload.panels[0].order, 1);
  assert.deepEqual(payload.panels[0].nodeIds, [base.nodes[0].id]);
  assert.equal(payload.panels[1].title, 'Ending Payoff');
  assert.deepEqual(payload.panels[1].nodeIds, [base.nodes[1].id]);
  assert.equal(payload.nodes[0].panelId, 'p-start');
});
