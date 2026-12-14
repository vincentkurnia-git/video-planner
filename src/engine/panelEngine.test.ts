import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkflowNode } from './nodeRegistry';
import {
  arrangePanelsHorizontally,
  assignNodeToPanel,
  computeNextSlotInPanel,
  createNextPanel,
  createStarterStoryboardPanels,
  deletePanelPreserveNodes,
  findContainingPanel,
  groupNodesIntoNewPanel,
  reorderPanelInSequence,
} from './panelEngine';

test('createNextPanel appends panels sequentially left-to-right from 01 to N', () => {
  const p1 = createNextPanel([], { title: 'Opening Hook' });
  const p2 = createNextPanel([p1], { title: 'Middle Turn' });
  const p3 = createNextPanel([p1, p2], { title: 'Closing Payoff' });

  assert.equal(p1.order, 1);
  assert.equal(p2.order, 2);
  assert.equal(p3.order, 3);
  assert.ok(p2.position.x > p1.position.x + p1.width);
  assert.ok(p3.position.x > p2.position.x + p2.width);
  assert.equal(p1.position.y, p2.position.y);
});

test('groupNodesIntoNewPanel wraps selected nodes cleanly and preserves unselected nodes', () => {
  const n1 = createWorkflowNode('idea', { x: 100, y: 120 }, { label: 'Hook Idea' });
  const n2 = createWorkflowNode('shot', { x: 400, y: 120 }, { label: 'Shot 1.1' });
  const n3 = createWorkflowNode('note', { x: 900, y: 400 }, { label: 'Loose Note' });

  const result = groupNodesIntoNewPanel([], [n1, n2, n3], [n1.id, n2.id], 'Panel 01: Opening');
  assert.ok(result.createdPanel);
  assert.equal(result.panels.length, 1);
  assert.equal(result.createdPanel.order, 1);

  const grouped1 = result.nodes.find((n) => n.id === n1.id)!;
  const grouped2 = result.nodes.find((n) => n.id === n2.id)!;
  const loose3 = result.nodes.find((n) => n.id === n3.id)!;

  assert.equal(grouped1.panelId, result.createdPanel.id);
  assert.equal(grouped2.panelId, result.createdPanel.id);
  assert.equal(loose3.panelId, undefined);
  assert.ok(result.createdPanel.position.x < n1.position.x);
  assert.ok(result.createdPanel.position.x + result.createdPanel.width > n2.position.x + 264);
});

test('reorderPanelInSequence swaps panel sequence and carries grouped child nodes along', () => {
  const panels = createStarterStoryboardPanels();
  const nA = createWorkflowNode('scene', { x: 0, y: 0 }, { label: 'Scene A' });
  const nB = createWorkflowNode('scene', { x: 0, y: 0 }, { label: 'Scene B' });

  const step1 = assignNodeToPanel(panels, [nA, nB], nA.id, panels[0].id);
  const step2 = assignNodeToPanel(step1.panels, step1.nodes, nB.id, panels[1].id);

  const initialNodeA = step2.nodes.find((n) => n.id === nA.id)!;
  const initialNodeB = step2.nodes.find((n) => n.id === nB.id)!;
  assert.ok(initialNodeA.position.x < initialNodeB.position.x);

  // Move Panel 2 left into slot 1
  const reordered = reorderPanelInSequence(step2.panels, step2.nodes, panels[1].id, -1);
  assert.equal(reordered.panels[0].id, panels[1].id);
  assert.equal(reordered.panels[0].order, 1);
  assert.equal(reordered.panels[1].id, panels[0].id);
  assert.equal(reordered.panels[1].order, 2);

  const movedNodeA = reordered.nodes.find((n) => n.id === nA.id)!;
  const movedNodeB = reordered.nodes.find((n) => n.id === nB.id)!;
  // Now Node B (in new Panel 01) should be to the left of Node A (in new Panel 02)
  assert.ok(movedNodeB.position.x < movedNodeA.position.x);

  // Verify each node is still strictly inside its panel's bounding box
  const panelForB = findContainingPanel(reordered.panels, {
    x: movedNodeB.position.x + 100,
    y: movedNodeB.position.y + 80,
  });
  assert.equal(panelForB?.id, panels[1].id);
});

test('deletePanelPreserveNodes removes the panel, renumbers remaining panels, and keeps nodes intact', () => {
  const panels = createStarterStoryboardPanels();
  const n1 = createWorkflowNode('idea', { x: 100, y: 140 }, { label: 'Opening Idea' });
  const assigned = assignNodeToPanel(panels, [n1], n1.id, panels[0].id);

  const afterDelete = deletePanelPreserveNodes(assigned.panels, assigned.nodes, panels[0].id);
  assert.equal(afterDelete.panels.length, 2);
  assert.equal(afterDelete.panels[0].order, 1);
  assert.equal(afterDelete.panels[1].order, 2);
  assert.equal(afterDelete.nodes.length, 1);
  assert.equal(afterDelete.nodes[0].panelId, undefined);
});

test('computeNextSlotInPanel places multiple nodes without overlapping and expands panel when needed', () => {
  const panel = createNextPanel([], { title: 'Sequence 1' });
  const n1 = createWorkflowNode('idea', { x: 0, y: 0 }, { label: 'N1' });
  const slot1 = computeNextSlotInPanel(panel, []);
  n1.position = slot1.position;
  n1.panelId = panel.id;

  const slot2 = computeNextSlotInPanel(slot1.updatedPanel, [n1]);
  assert.notEqual(slot1.position.x, slot2.position.x);

  const arranged = arrangePanelsHorizontally([slot2.updatedPanel], [n1]);
  assert.equal(arranged.panels[0].position.x, 60);
});
