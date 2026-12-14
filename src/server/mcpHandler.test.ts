import test from 'node:test';
import assert from 'node:assert/strict';
import { createInMemoryMcpState, handleMcpJsonRpc } from './mcpHandler';

test('MCP initialize, ping, and tools/list respond with spec-compliant JSON-RPC 2.0 payloads', () => {
  const state = createInMemoryMcpState('https://studio.example.com');

  const init = handleMcpJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' }, state);
  assert.ok(init && !init.error);
  const initResult = init.result as { protocolVersion: string; serverInfo: { name: string } };
  assert.equal(initResult.serverInfo.name, 'ai-video-workflow-studio');
  assert.ok(initResult.protocolVersion);

  const notif = handleMcpJsonRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, state);
  assert.equal(notif, null);

  const ping = handleMcpJsonRpc({ jsonrpc: '2.0', id: 2, method: 'ping' }, state);
  assert.deepEqual(ping, { jsonrpc: '2.0', id: 2, result: {} });

  const list = handleMcpJsonRpc({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, state);
  const tools = (list?.result as { tools: Array<{ name: string }> }).tools;
  assert.ok(tools.some((t) => t.name === 'get_synced_concept'));
  assert.ok(tools.some((t) => t.name === 'compile_concept_handoff'));
  assert.ok(tools.some((t) => t.name === 'generate_universal_prompts'));
  assert.ok(tools.some((t) => t.name === 'create_video_concept_plan'));
  assert.ok(tools.some((t) => t.name === 'list_workflow_templates'));
});

test('MCP tools/call creates, syncs, and retrieves video concept handoffs and prompts', () => {
  const state = createInMemoryMcpState('https://studio.example.com');

  const created = handleMcpJsonRpc(
    {
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: {
        name: 'create_video_concept_plan',
        arguments: {
          title: 'Solar Punk Delivery',
          concept: 'A courier glides over lush rooftop gardens delivering a glowing seed pod.',
          aspectRatio: '9:16',
          durationSec: 24,
          panelBeats: ['Opening launch from rooftop', 'Gliding through wind turbines', 'Safe handoff at dusk'],
          syncAsActive: true,
        },
      },
    },
    state
  );
  assert.ok(created && !created.error);
  assert.equal(state.getSyncedProject().title, 'Solar Punk Delivery');
  assert.equal(state.getSyncedProject().panels?.length, 3);

  const fetched = handleMcpJsonRpc(
    {
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: { name: 'get_synced_concept', arguments: { format: 'markdown' } },
    },
    state
  );
  const text = (fetched?.result as { content: Array<{ text: string }> }).content[0].text;
  assert.ok(text.includes('Solar Punk Delivery'));
  assert.ok(text.includes('Panel 01'));
  assert.ok(text.includes('Panel 03'));

  const prompts = handleMcpJsonRpc(
    {
      jsonrpc: '2.0',
      id: 12,
      method: 'tools/call',
      params: { name: 'generate_universal_prompts', arguments: {} },
    },
    state
  );
  assert.ok(prompts && !prompts.error);
  const promptData = (prompts.result as { structuredContent: { projectTitle: string; count: number } })
    .structuredContent;
  assert.equal(promptData.projectTitle, 'Solar Punk Delivery');
  assert.ok(promptData.count >= 1);
});

test('MCP resources/read and prompts/get serve live concept and SKILL.md', () => {
  const state = createInMemoryMcpState('https://studio.example.com');

  const skillRes = handleMcpJsonRpc(
    {
      jsonrpc: '2.0',
      id: 20,
      method: 'resources/read',
      params: { uri: 'studio://skill/SKILL.md' },
    },
    state
  );
  const skillText = (skillRes?.result as { contents: Array<{ text: string }> }).contents[0].text;
  assert.ok(skillText.includes('name: ai-video-workflow-studio'));
  assert.ok(skillText.includes('https://studio.example.com/mcp'));

  const promptRes = handleMcpJsonRpc(
    {
      jsonrpc: '2.0',
      id: 21,
      method: 'prompts/get',
      params: { name: 'breakdown-video-concept', arguments: { focus: 'cinematography' } },
    },
    state
  );
  const msg = (
    promptRes?.result as { messages: Array<{ content: { text: string } }> }
  ).messages[0].content.text;
  assert.ok(msg.includes('cinematography'));

  const badMethod = handleMcpJsonRpc({ jsonrpc: '2.0', id: 22, method: 'unknown/method' }, state);
  assert.equal(badMethod?.error?.code, -32601);
});
