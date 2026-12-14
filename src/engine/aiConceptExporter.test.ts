import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleTravelerProject } from '../data/templates';
import { attachImageToNodeInProject } from './workflowEngine';
import {
  buildAiConceptSpec,
  exportAiConceptJson,
  exportAiConceptMarkdown,
} from './aiConceptExporter';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('buildAiConceptSpec preserves sequential panel order, grouped nodes, connections, and image inventory', () => {
  const base = createSampleTravelerProject();
  const withImage = attachImageToNodeInProject(base, 'node-char-1', {
    dataUrl: SAMPLE_PNG,
    name: 'mara-portrait.png',
  });

  const projectWithPanels = {
    ...withImage,
    panels: [
      {
        id: 'panel-2',
        order: 2,
        title: 'Ending · Resolution',
        summary: 'Mara finds the glowing lantern',
        position: { x: 750, y: 60 },
        width: 620,
        height: 460,
      },
      {
        id: 'panel-1',
        order: 1,
        title: 'Beginning · Rainy Arrival',
        summary: 'Establish setting and hero',
        position: { x: 60, y: 60 },
        width: 620,
        height: 460,
      },
    ],
    nodes: withImage.nodes.map((n) =>
      n.id === 'node-char-1' || n.id === 'node-idea-1'
        ? { ...n, panelId: 'panel-1' }
        : n.id === 'node-shot-1'
          ? { ...n, panelId: 'panel-2' }
          : n
    ),
  };

  const spec = buildAiConceptSpec(projectWithPanels, {
    videoPlatform: 'Veo',
    imagePlatform: 'Flux',
    includeInlineImages: false,
    exportedAt: '2026-12-13T00:00:00.000Z',
  });

  assert.equal(spec.schema, 'ai-video-concept-spec/v1');
  assert.equal(spec.project.targetVideoGenerator, 'Veo');
  assert.equal(spec.project.targetImageGenerator, 'Flux');
  assert.equal(spec.storyboardPanels.length, 2);
  assert.equal(spec.storyboardPanels[0].panelNumber, '01');
  assert.equal(spec.storyboardPanels[0].title, 'Beginning · Rainy Arrival');
  assert.equal(spec.storyboardPanels[0].nodes.length, 2);
  assert.equal(spec.storyboardPanels[1].panelNumber, '02');
  assert.equal(spec.storyboardPanels[1].title, 'Ending · Resolution');
  assert.equal(spec.storyboardPanels[1].nodes.length, 1);

  assert.equal(spec.referenceImages.length, 1);
  assert.equal(spec.referenceImages[0].imageName, 'mara-portrait.png');
  assert.equal(spec.referenceImages[0].panelNumber, '01');
  assert.equal(spec.referenceImages[0].includedInlineData, false);

  const charExport = spec.storyboardPanels[0].nodes.find((n) => n.id === 'node-char-1');
  assert.equal(charExport?.referenceImage?.name, 'mara-portrait.png');
  assert.equal(charExport?.referenceImage?.dataUrl, undefined);

  // Verify inline image opt-in embeds dataUrl cleanly
  const withInline = buildAiConceptSpec(projectWithPanels, {
    includeInlineImages: true,
  });
  const charInline = withInline.storyboardPanels[0].nodes.find((n) => n.id === 'node-char-1');
  assert.equal(charInline?.referenceImage?.dataUrl, SAMPLE_PNG);
});

test('exportAiConceptMarkdown and exportAiConceptJson produce valid AI-ingestible handoff files', () => {
  const base = createSampleTravelerProject();
  const projectWithPanel = {
    ...base,
    panels: [
      {
        id: 'p-1',
        order: 1,
        title: 'Opening Hook',
        summary: 'Rain hits neon cobblestones',
        position: { x: 60, y: 60 },
        width: 620,
        height: 460,
      },
    ],
    nodes: base.nodes.map((n, idx) => (idx === 0 ? { ...n, panelId: 'p-1' } : n)),
  };

  const defaultMd = exportAiConceptMarkdown(projectWithPanel);
  assert.ok(defaultMd.includes('Universal Image & Video Prompts'));
  assert.ok(!defaultMd.includes('Midjourney'));
  assert.ok(!defaultMd.includes('Runway'));

  const md = exportAiConceptMarkdown(projectWithPanel, {
    videoPlatform: 'Runway',
    imagePlatform: 'Midjourney',
  });

  assert.ok(md.includes('# AI VIDEO CONCEPT INPUT'));
  assert.ok(md.includes('## AI INSTRUCTIONS (READ FIRST)'));
  assert.ok(md.includes('## SEQUENTIAL STORYBOARD PANELS'));
  assert.ok(md.includes('### Panel 01 — Opening Hook'));
  assert.ok(md.includes('Beat Summary: Rain hits neon cobblestones'));
  assert.ok(md.includes('## CONCEPT FLOW & CONNECTIONS'));

  const jsonStr = exportAiConceptJson(projectWithPanel, {
    videoPlatform: 'Sora',
    imagePlatform: 'Flux',
  });
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.schema, 'ai-video-concept-spec/v1');
  assert.equal(parsed.project.targetVideoGenerator, 'Sora');
  assert.equal(parsed.storyboardPanels[0].title, 'Opening Hook');
});
