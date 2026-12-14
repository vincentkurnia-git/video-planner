import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERMES_MCP_SERVER_KEY,
  HERMES_SKILL_NAME,
  buildHermesInstallCommands,
  buildHermesMcpConfigYaml,
  buildHermesSkillMarkdown,
} from './hermesPackage';

test('buildHermesSkillMarkdown produces valid agentskills.io YAML frontmatter for Hermes Agent', () => {
  const md = buildHermesSkillMarkdown('https://studio.example.com/');
  assert.ok(md.startsWith('---\n'));
  assert.match(md, new RegExp(`name: ${HERMES_SKILL_NAME}`));
  assert.ok(HERMES_SKILL_NAME.length <= 64);
  assert.match(HERMES_SKILL_NAME, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(md.includes('metadata:\n  hermes:\n    tags:'));
  assert.ok(md.includes('https://studio.example.com/mcp'));
  assert.ok(md.includes('get_synced_concept'));
  assert.ok(md.includes('compile_concept_handoff'));
  assert.ok(md.includes('generate_universal_prompts'));
});

test('buildHermesMcpConfigYaml outputs valid mcp_servers block with normalized /mcp url', () => {
  const yaml = buildHermesMcpConfigYaml('https://studio.example.com///');
  assert.ok(yaml.includes('mcp_servers:'));
  assert.ok(yaml.includes(`${HERMES_MCP_SERVER_KEY}:`));
  assert.ok(yaml.includes('url: "https://studio.example.com/mcp"'));
  assert.ok(yaml.includes('enabled: true'));
});

test('buildHermesInstallCommands targets ~/.hermes/skills and tests MCP connection', () => {
  const cmd = buildHermesInstallCommands('https://studio.example.com');
  assert.ok(cmd.includes(`~/.hermes/skills/${HERMES_SKILL_NAME}/SKILL.md`));
  assert.ok(cmd.includes('https://studio.example.com/hermes/SKILL.md'));
  assert.ok(cmd.includes(`hermes mcp test ${HERMES_MCP_SERVER_KEY}`));
});
