---
name: ai-video-workflow-studio
description: Plan, inspect, break down, and generate universal Image and Video prompts from AI Video Workflow Studio concepts, sequential storyboard panels, and connected nodes via MCP or exported concept files.
version: 1.0.0
author: AI Video Workflow Studio
license: MIT
platforms: [macos, linux, windows]
metadata:
  hermes:
    tags: [video, storyboard, pre-production, prompts, mcp, creative]
---

# AI Video Workflow Studio

Use this skill whenever the user wants to concept a video, inspect or break down a storyboard project from AI Video Workflow Studio, organize scenes into sequential panels (Panel 01 to Panel N), or generate universal platform-agnostic Image and Video prompts.

## Available MCP Tools

When connected to the studio MCP server (`mcp_servers.ai_video_workflow_studio` in `~/.hermes/config.yaml`), these tools are available directly:

1. `get_synced_concept` — Fetches the active video concept synced from the studio UI (including ordered storyboard panels, nodes, functional connector graph, and uploaded image inventory).
2. `compile_concept_handoff` — Compiles the synced concept (or a provided concept spec) into a structured Markdown or JSON production handoff ready for shot-by-shot video generation.
3. `generate_universal_prompts` — Synthesizes universal, platform-agnostic Image Prompts and Video Prompts from the concept without locking into any single generator syntax.
4. `create_video_concept_plan` — Builds a fresh structured video concept with sequential panels and nodes from a brief (title, category, aspect ratio, duration, and panel beats).
5. `list_workflow_templates` — Lists built-in video pre-production templates (Cinematic Short Film, TikTok/Reels, Commercial, Product Showcase, Animation, Documentary, etc.).

## Available MCP Resources

- `studio://concept/current.md` — Current synced video concept in Markdown handoff format.
- `studio://concept/current.json` — Current synced video concept in structured JSON format.
- `studio://skill/SKILL.md` — Latest skill definition served directly by the app.

## Workflow Procedure

1. **Load Concept Context**: Call `get_synced_concept` (or read any `*-ai-concept-handoff.md` / `*-ai-concept-spec.json` file provided by the user).
2. **Respect Panel Chronology**: Always preserve the exact sequential order from `Panel 01` through the final panel (`Panel N`). Treat each panel as a distinct visual beat from beginning to end.
3. **Honor Functional Connections**:
   - **Flow** (`sequence`) edges define narrative/pipeline progression.
   - **Reference** (`reference`) edges lock Character, Environment, and Keyframe visual continuity.
   - **Style** (`style`) edges govern color grading, film texture, and lens characteristics.
   - **Audio / FX** (`atmosphere`) edges control voiceover, music, SFX, and transitions.
   - **Output** (`output`) edges feed into the final production blueprint.
4. **Produce Universal Prompts**: Write clear, natural-language Image Prompts (for character sheets, environments, and keyframes) and 4–6 second Video Prompts (subject, framing, camera angle & movement, lighting, action) with no proprietary platform flags.
5. **Deliver Actionable Breakdown**: When asked to break down a concept for video production, output (a) continuity bible (characters, locations, style), (b) ordered panel-by-panel shot list with timing, (c) keyframe image prompts, (d) video clip prompts, and (e) audio & transition notes.
