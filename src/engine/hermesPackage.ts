export const HERMES_SKILL_NAME = 'ai-video-workflow-studio';
export const HERMES_MCP_SERVER_KEY = 'ai_video_workflow_studio';
export const HERMES_APP_VERSION = '1.0.0';

function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  return trimmed || 'http://localhost:3000';
}

/**
 * Generates a valid Hermes Agent (agentskills.io) SKILL.md file with YAML
 * frontmatter and clear procedural instructions for using the studio MCP tools
 * or exported concept handoff files.
 */
export function buildHermesSkillMarkdown(baseUrl: string): string {
  const origin = normalizeBaseUrl(baseUrl);
  const mcpUrl = `${origin}/mcp`;

  return [
    '---',
    `name: ${HERMES_SKILL_NAME}`,
    'description: Plan, inspect, break down, and generate universal Image and Video prompts from AI Video Workflow Studio concepts, sequential storyboard panels, and connected nodes via MCP or exported concept files.',
    `version: ${HERMES_APP_VERSION}`,
    'author: AI Video Workflow Studio',
    'license: MIT',
    'platforms: [macos, linux, windows]',
    'metadata:',
    '  hermes:',
    '    tags: [video, storyboard, pre-production, prompts, mcp, creative]',
    '---',
    '',
    '# AI Video Workflow Studio',
    '',
    'Use this skill whenever the user wants to concept a video, inspect or break down a storyboard project from AI Video Workflow Studio, organize scenes into sequential panels (Panel 01 to Panel N), or generate universal platform-agnostic Image and Video prompts.',
    '',
    '## Connected MCP Endpoint',
    '',
    `- **MCP URL**: \`${mcpUrl}\``,
    `- **Config Key**: \`${HERMES_MCP_SERVER_KEY}\` (in \`~/.hermes/config.yaml\`)`,
    '',
    '## Available MCP Tools',
    '',
    '1. `get_synced_concept` — Fetches the active video concept synced from the studio UI (including ordered storyboard panels, nodes, functional connector graph, and uploaded image inventory).',
    '2. `compile_concept_handoff` — Compiles the synced concept (or a provided concept spec) into a structured Markdown or JSON production handoff ready for shot-by-shot video generation.',
    '3. `generate_universal_prompts` — Synthesizes universal, platform-agnostic Image Prompts and Video Prompts from the concept without locking into any single generator syntax.',
    '4. `create_video_concept_plan` — Builds a fresh structured video concept with sequential panels and nodes from a brief (title, category, aspect ratio, duration, and panel beats).',
    '5. `list_workflow_templates` — Lists built-in video pre-production templates (Cinematic Short Film, TikTok/Reels, Commercial, Product Showcase, Animation, Documentary, etc.).',
    '',
    '## Available MCP Resources',
    '',
    '- `studio://concept/current.md` — Current synced video concept in Markdown handoff format.',
    '- `studio://concept/current.json` — Current synced video concept in structured JSON format.',
    '- `studio://skill/SKILL.md` — Latest skill definition served directly by the app.',
    '',
    '## Workflow Procedure',
    '',
    '1. **Load Concept Context**: Call `get_synced_concept` (or read any `*-ai-concept-handoff.md` / `*-ai-concept-spec.json` file provided by the user).',
    '2. **Respect Panel Chronology**: Always preserve the exact sequential order from `Panel 01` through the final panel (`Panel N`). Treat each panel as a distinct visual beat from beginning to end.',
    '3. **Honor Functional Connections**:',
    '   - **Flow** (`sequence`) edges define narrative/pipeline progression.',
    '   - **Reference** (`reference`) edges lock Character, Environment, and Keyframe visual continuity.',
    '   - **Style** (`style`) edges govern color grading, film texture, and lens characteristics.',
    '   - **Audio / FX** (`atmosphere`) edges control voiceover, music, SFX, and transitions.',
    '   - **Output** (`output`) edges feed into the final production blueprint.',
    '4. **Produce Universal Prompts**: Write clear, natural-language Image Prompts (for character sheets, environments, and keyframes) and 4–6 second Video Prompts (subject, framing, camera angle & movement, lighting, action) with no proprietary platform flags.',
    '5. **Deliver Actionable Breakdown**: When asked to break down a concept for video production, output (a) continuity bible (characters, locations, style), (b) ordered panel-by-panel shot list with timing, (c) keyframe image prompts, (d) video clip prompts, and (e) audio & transition notes.',
    '',
  ].join('\n');
}

/**
 * Generates a `~/.hermes/config.yaml` MCP server configuration block for
 * connecting Hermes Agent to this studio's Streamable HTTP MCP endpoint.
 */
export function buildHermesMcpConfigYaml(baseUrl: string): string {
  const origin = normalizeBaseUrl(baseUrl);
  const mcpUrl = `${origin}/mcp`;

  return [
    '# Add this block under `mcp_servers:` in ~/.hermes/config.yaml',
    'mcp_servers:',
    `  ${HERMES_MCP_SERVER_KEY}:`,
    `    url: "${mcpUrl}"`,
    '    enabled: true',
    '    timeout: 120',
    '    connect_timeout: 30',
    '',
  ].join('\n');
}

/**
 * Generates copy-ready terminal commands to install the skill into
 * `~/.hermes/skills/ai-video-workflow-studio/SKILL.md` and register/test the MCP server.
 */
export function buildHermesInstallCommands(baseUrl: string): string {
  const origin = normalizeBaseUrl(baseUrl);
  const skillUrl = `${origin}/hermes/SKILL.md`;
  const mcpUrl = `${origin}/mcp`;

  return [
    '# 1. Install the skill into Hermes Agent (~/.hermes/skills/)',
    `mkdir -p ~/.hermes/skills/${HERMES_SKILL_NAME}`,
    `curl -fsSL "${skillUrl}" -o ~/.hermes/skills/${HERMES_SKILL_NAME}/SKILL.md`,
    '',
    '# 2. Add the MCP server to ~/.hermes/config.yaml (if not already added)',
    'cat <<\'EOF\' >> ~/.hermes/config.yaml',
    '',
    'mcp_servers:',
    `  ${HERMES_MCP_SERVER_KEY}:`,
    `    url: "${mcpUrl}"`,
    '    enabled: true',
    '    timeout: 120',
    'EOF',
    '',
    '# 3. Reload and verify in Hermes Agent',
    `hermes mcp test ${HERMES_MCP_SERVER_KEY}`,
    '# Or inside an active Hermes chat session run: /reload_mcp',
    '',
  ].join('\n');
}
