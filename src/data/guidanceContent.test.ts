import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONNECTOR_ROLE_DESCRIPTIONS,
  GUIDANCE_SECTIONS,
  GUIDE_SHORTCUTS,
  filterGuidanceSections,
} from './guidanceContent';
import { CONNECTOR_LEGEND_ROLES } from '../engine/edgeStyles';

test('every guidance section has complete Indonesian and English copy', () => {
  assert.ok(GUIDANCE_SECTIONS.length >= 8);
  for (const section of GUIDANCE_SECTIONS) {
    assert.ok(section.title.id.trim().length > 0);
    assert.ok(section.title.en.trim().length > 0);
    assert.ok(section.summary.id.trim().length > 0);
    assert.ok(section.summary.en.trim().length > 0);
    assert.ok(section.items.length > 0);
    for (const item of section.items) {
      assert.ok(item.title.id.trim().length > 0);
      assert.ok(item.title.en.trim().length > 0);
      assert.ok(item.description.id.trim().length > 0);
      assert.ok(item.description.en.trim().length > 0);
    }
  }
});

test('connector descriptions cover every functional connector role', () => {
  for (const role of CONNECTOR_LEGEND_ROLES) {
    assert.ok(CONNECTOR_ROLE_DESCRIPTIONS[role].id.trim().length > 0);
    assert.ok(CONNECTOR_ROLE_DESCRIPTIONS[role].en.trim().length > 0);
  }
  assert.ok(GUIDE_SHORTCUTS.length >= 5);
});

test('filterGuidanceSections filters accurately in Indonesian and English', () => {
  assert.equal(filterGuidanceSections(GUIDANCE_SECTIONS, '', 'id').length, GUIDANCE_SECTIONS.length);

  const panelMatches = filterGuidanceSections(GUIDANCE_SECTIONS, 'panel', 'id');
  assert.ok(panelMatches.some((s) => s.id === 'sequential-panels'));

  const connectorMatches = filterGuidanceSections(GUIDANCE_SECTIONS, 'panah', 'id');
  assert.ok(connectorMatches.some((s) => s.id === 'connector-lines'));

  const exportMatches = filterGuidanceSections(GUIDANCE_SECTIONS, 'json', 'en');
  assert.ok(exportMatches.some((s) => s.id === 'ai-export'));

  const emptyMatches = filterGuidanceSections(GUIDANCE_SECTIONS, 'zzzz-nonexistent-term', 'id');
  assert.equal(emptyMatches.length, 0);
});
