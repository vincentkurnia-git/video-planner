# AI Video Workflow Studio

## Master Build Prompt for Google AI Studio

> **Project type:** Beginner-friendly AI video pre-production planner\
> **Primary purpose:** Design, organize, and map AI video production
> workflows.\
> **Important:** This application does not generate or render videos. It
> prepares structured creative plans and prompts for external tools such
> as Runway, Higgsfield, Kling, Veo, Sora, Midjourney, and similar
> platforms.

------------------------------------------------------------------------

# Part 1 --- Master Prompt

Copy the prompt below into Google AI Studio Build mode.

------------------------------------------------------------------------

# PROJECT: AI VIDEO WORKFLOW STUDIO

## Build a Beginner-Friendly Visual AI Video Pre-Production Planner

### 1. PROJECT OVERVIEW

Build a modern, interactive web application called **AI Video Workflow
Studio**.

The application is a visual planning and pre-production environment for
people who want to create AI-generated videos.

The application DOES NOT generate videos, render videos, or directly
generate AI video files.

Instead, its purpose is to help users transform a simple idea into a
complete, organized, visual production workflow.

Users should be able to plan every important aspect of their video,
including:

-   Story concept and storytelling.
-   Character design and consistency.
-   Environment and location design.
-   Visual style and art direction.
-   Scene composition.
-   Camera angles and camera movements.
-   Character actions and motion.
-   Lighting and atmosphere.
-   Scene transitions.
-   Voice-over and dialogue.
-   Sound design and music direction.
-   Individual AI image and video generation prompts.

The final result should be a structured production blueprint that users
can take to external AI tools such as Runway, Higgsfield, Kling, Veo,
Sora, Midjourney, or other image and video generation platforms.

### 2. CORE DESIGN PHILOSOPHY

The application should combine three concepts:

1.  **ComfyUI:** A visual node-based workflow editor where users can
    connect different production stages.
2.  **Midjourney:** An intuitive creative environment for developing
    characters, environments, visual styles, and visual references.
3.  **Professional Video Pre-Production:** A structured system for
    planning stories, scenes, shots, camera movements, and production
    requirements.

However, the application must be beginner-friendly.

Do not make the interface overly technical.

A beginner who has never created an AI video should be able to start
with a simple idea and gradually develop it into a complete production
plan.

The application should provide explanations, suggestions, examples, and
guided workflows.

### 3. MAIN APPLICATION LAYOUT

Create a professional desktop-first application with a modern dark
interface.

Use a clean visual design inspired by ComfyUI, Linear, Figma, and
professional creative software.

The main layout should consist of:

#### A. Left Sidebar --- Project Navigation

Include:

-   Dashboard
-   My Projects
-   Workflow Templates
-   Asset Library
-   Character Library
-   Environment Library
-   Prompt Library
-   Settings

#### B. Main Workspace --- Visual Workflow Canvas

This is the application's primary working area.

Create a large, interactive, zoomable, pannable canvas where users can
create, move, connect, edit, and organize workflow nodes.

The canvas should support:

-   Drag-and-drop nodes.
-   Connecting nodes using visual connectors.
-   Deleting and duplicating nodes.
-   Zoom in and zoom out.
-   Fit to screen.
-   Mini-map navigation.
-   Selecting multiple nodes.
-   Moving groups of nodes.
-   Saving workflow progress.
-   Undo and redo.
-   Adding notes and annotations.
-   Organizing nodes into sections or groups.

Use a node-based visual workflow system similar to ComfyUI, but make the
appearance more approachable and less technical.

#### C. Right Sidebar --- Inspector and AI Assistant

When users select a node, display its details in the right panel.

Allow users to edit node properties, descriptions, prompts, images,
references, and other relevant information.

Include an AI Creative Assistant that helps users develop their ideas,
improve prompts, identify missing production details, and suggest
improvements.

#### D. Top Toolbar

Include:

-   Project name.
-   Save status.
-   Undo / Redo.
-   Zoom controls.
-   Preview mode.
-   AI Assistant.
-   Export.
-   Project settings.

### 4. PROJECT CREATION SYSTEM

When users click "New Project", display a guided project creation
process.

Collect the following information:

-   Project title.
-   Video category.
-   Video concept or initial idea.
-   Target platform.
-   Target audience.
-   Preferred visual style.
-   Estimated video duration.
-   Aspect ratio.
-   Language.
-   Production complexity.

Video categories should include:

1.  Cinematic Short Film
2.  TikTok / Reels / Shorts
3.  YouTube Video
4.  Advertisement / Commercial
5.  Product Showcase
6.  Educational Video
7.  Tutorial / Explainer
8.  Music Video
9.  Animation
10. Storytelling / Documentary
11. AI Character Content
12. Other / Custom

Aspect ratios:

-   16:9 --- YouTube / Landscape.
-   9:16 --- TikTok / Reels / Shorts.
-   1:1 --- Square content.
-   4:5 --- Social media portrait.
-   21:9 --- Cinematic widescreen.

Allow users to create a project manually or select a prebuilt workflow
template.

### 5. NODE-BASED WORKFLOW SYSTEM

Create a modular node system.

Each node represents one stage of the video production process.

Nodes should have different visual identities based on their categories.

Implement the following node types:

#### NODE 01 --- IDEA / CONCEPT

**Purpose:** Define the core idea of the video.

Fields:

-   Video title.
-   Main concept.
-   Video objective.
-   Target audience.
-   Core message.
-   Genre.
-   Mood.
-   Inspiration.
-   Creative direction.

AI assistance:

-   Expand a short idea into a complete concept.
-   Suggest alternative concepts.
-   Identify the strongest creative direction.
-   Suggest storytelling approaches.

#### NODE 02 --- STORY DEVELOPMENT

**Purpose:** Develop the narrative.

Fields:

-   Story title.
-   Logline.
-   Synopsis.
-   Beginning.
-   Conflict.
-   Climax.
-   Ending.
-   Narrative structure.
-   Main emotional experience.

Support storytelling structures:

-   Three-act structure.
-   Hero's journey.
-   Problem-solution.
-   Before-and-after.
-   Documentary structure.
-   Tutorial structure.
-   Commercial storytelling.

AI assistance:

-   Expand the story.
-   Improve narrative flow.
-   Suggest plot twists.
-   Improve emotional impact.
-   Identify storytelling weaknesses.

#### NODE 03 --- CHARACTER DESIGN

**Purpose:** Create and manage consistent characters.

Each character should have:

-   Character name.
-   Character role.
-   Age.
-   Gender presentation.
-   Physical appearance.
-   Facial features.
-   Hairstyle.
-   Clothing.
-   Accessories.
-   Personality.
-   Body language.
-   Voice characteristics.
-   Character background.
-   Reference images.
-   Character consistency description.

Provide a dedicated Character Card.

Allow multiple characters within one project.

Include character consistency controls so that the same character
description can be reused across multiple scenes.

Generate:

-   Character master description.
-   Character visual prompt.
-   Front view description.
-   Side view description.
-   Back view description.
-   Facial expression variations.
-   Outfit variations.

#### NODE 04 --- ENVIRONMENT / WORLD DESIGN

**Purpose:** Develop the visual world of the video.

Fields:

-   Environment name.
-   Location.
-   Interior / Exterior.
-   Time of day.
-   Weather.
-   Architecture.
-   Background elements.
-   Environmental details.
-   Color palette.
-   Lighting.
-   Atmosphere.
-   Mood.
-   Reference images.

Support multiple environments.

Generate an Environment Master Description that can be reused across
scenes to maintain visual consistency.

#### NODE 05 --- VISUAL STYLE / ART DIRECTION

**Purpose:** Establish the overall visual identity.

Allow users to configure:

-   Realistic.
-   Photorealistic.
-   Cinematic.
-   Anime.
-   3D Animation.
-   Pixar-inspired 3D aesthetic.
-   Cartoon.
-   Documentary.
-   Cyberpunk.
-   Fantasy.
-   Vintage.
-   Commercial photography.
-   Minimalist.
-   Custom style.

Additional settings:

-   Color grading.
-   Contrast.
-   Saturation.
-   Lighting style.
-   Film texture.
-   Visual references.
-   Lens characteristics.
-   Rendering aesthetic.

Generate a Visual Style Guide that applies consistently throughout the
project.

#### NODE 06 --- SCENE PLANNING

**Purpose:** Divide the story into individual scenes.

Each scene should contain:

-   Scene number.
-   Scene title.
-   Scene description.
-   Location.
-   Characters involved.
-   Time of day.
-   Emotional purpose.
-   Narrative purpose.
-   Estimated duration.
-   Required visual assets.

Allow users to add, delete, duplicate, and reorder scenes.

Support multiple scenes within a single project.

#### NODE 07 --- SHOT PLANNING

**Purpose:** Break scenes into individual shots.

Each shot should include:

-   Shot number.
-   Parent scene.
-   Shot description.
-   Subject.
-   Subject position.
-   Composition.
-   Foreground.
-   Background.
-   Camera angle.
-   Camera distance.
-   Camera movement.
-   Lens characteristics.
-   Lighting.
-   Duration.
-   Motion description.
-   Visual focus.

Camera angles:

-   Eye-level.
-   Low angle.
-   High angle.
-   Bird's-eye view.
-   Worm's-eye view.
-   Dutch angle.
-   Over-the-shoulder.
-   POV.

Camera shots:

-   Extreme wide shot.
-   Wide shot.
-   Full shot.
-   Medium shot.
-   Medium close-up.
-   Close-up.
-   Extreme close-up.

Camera movements:

-   Static.
-   Pan left / right.
-   Tilt up / down.
-   Dolly in / out.
-   Tracking shot.
-   Follow shot.
-   Crane movement.
-   Orbit.
-   Handheld.
-   Zoom in / out.

#### NODE 08 --- MOTION / ACTION DESIGN

**Purpose:** Define what happens during the video.

Fields:

-   Main subject action.
-   Secondary actions.
-   Character movement.
-   Facial expressions.
-   Body movement.
-   Object movement.
-   Environmental movement.
-   Camera movement.
-   Movement speed.
-   Motion intensity.
-   Start state.
-   End state.
-   Motion continuity.

Allow users to describe motion in chronological order.

Example:

-   0--2 seconds: A woman slowly turns her head toward the camera.
-   2--4 seconds: She takes two steps forward.
-   4--6 seconds: The camera smoothly tracks backward while maintaining
    her position in the frame.

The AI assistant should help transform vague movement descriptions into
precise, physically understandable motion instructions.

#### NODE 09 --- IMAGE GENERATION PROMPT

**Purpose:** Create prompts for generating visual assets.

Generate separate prompts for:

-   Character reference images.
-   Character expressions.
-   Character outfits.
-   Environment references.
-   Scene compositions.
-   Storyboard frames.
-   Product references.
-   Lighting references.

Every generated prompt should include relevant visual details from the
connected project nodes.

Users should be able to select the target image generation tool and
adapt prompt formatting where appropriate.

#### NODE 10 --- VIDEO GENERATION PROMPT

**Purpose:** Create production-ready prompts for external AI video
generators.

Each prompt should include:

-   Main subject.
-   Subject appearance.
-   Environment.
-   Main action.
-   Secondary motion.
-   Camera angle.
-   Camera movement.
-   Composition.
-   Lighting.
-   Atmosphere.
-   Visual style.
-   Motion behavior.
-   Duration.
-   Continuity instructions.
-   Negative instructions, when supported.

Create separate prompt outputs for:

-   Runway.
-   Kling.
-   Veo.
-   Sora.
-   Higgsfield.
-   Generic AI video generators.

Do not assume that all platforms use identical prompting conventions.

The output should be adaptable, clearly structured, and editable.

#### NODE 11 --- AUDIO / SOUND DESIGN

**Purpose:** Plan the audio elements.

Fields:

-   Dialogue.
-   Voice-over.
-   Narration.
-   Character voice.
-   Background music.
-   Sound effects.
-   Ambient sound.
-   Audio atmosphere.
-   Timing.
-   Emotional tone.

Allow users to associate audio elements with specific scenes or shots.

#### NODE 12 --- TRANSITION / EDITING

**Purpose:** Plan how scenes and shots connect.

Include:

-   Cut.
-   Fade in.
-   Fade out.
-   Cross dissolve.
-   Match cut.
-   Whip pan.
-   Speed ramp.
-   Jump cut.
-   Morph transition.
-   Custom transition.

Allow users to define transition duration and describe the intended
visual effect.

#### NODE 13 --- FINAL PRODUCTION BLUEPRINT

**Purpose:** Compile the entire project into an organized production
document.

Generate:

1.  Project overview.
2.  Creative concept.
3.  Story synopsis.
4.  Character descriptions.
5.  Environment descriptions.
6.  Visual style guide.
7.  Scene breakdown.
8.  Shot list.
9.  Storyboard descriptions.
10. Image generation prompts.
11. Video generation prompts.
12. Motion instructions.
13. Audio instructions.
14. Transition instructions.
15. Production notes.

Allow export as:

-   PDF.
-   Markdown.
-   JSON.
-   TXT.

Also allow copying individual prompts.

### 6. WORKFLOW CONNECTION LOGIC

The application must support actual connections between nodes.

Create a logical workflow where information flows from one production
stage to another.

Example:

``` text
IDEA
  ↓
STORY DEVELOPMENT
  ↓
CHARACTER DESIGN
  ↓
ENVIRONMENT DESIGN
  ↓
VISUAL STYLE
  ↓
SCENE PLANNING
  ↓
SHOT PLANNING
  ↓
MOTION DESIGN
  ↓
IMAGE PROMPTS
  ↓
VIDEO PROMPTS
  ↓
AUDIO / SOUND DESIGN
  ↓
FINAL PRODUCTION BLUEPRINT
```

Important:

This should not be a rigid linear workflow.

Users must be able to create branches, connect nodes in different
orders, reuse information, and develop multiple creative alternatives.

For example:

``` text
Character Design → Scene 1
Character Design → Scene 2
Character Design → Scene 3
```

The same character should be reusable across multiple scenes without
manually rewriting the entire character description.

Similarly:

``` text
Environment A → Scene 1
Environment A → Scene 3
Environment B → Scene 2
```

Implement a system that distinguishes between:

-   Input connections.
-   Output connections.
-   Reference connections.
-   Dependency connections.

When a connected source node is updated, notify the user that dependent
nodes may need updating.

Do not silently overwrite the user's existing work.

### 7. AI CREATIVE ASSISTANT

Integrate Google's Gemini API for creative planning and text generation.

The AI assistant must understand the context of the current project and
selected nodes.

It should be able to:

-   Develop ideas.
-   Expand story concepts.
-   Generate character descriptions.
-   Generate environment descriptions.
-   Suggest visual styles.
-   Create scene breakdowns.
-   Generate shot lists.
-   Improve camera instructions.
-   Describe realistic motion.
-   Generate image prompts.
-   Generate video prompts.
-   Detect missing information.
-   Identify inconsistencies between scenes.
-   Suggest improvements.

Provide several interaction modes:

**Generate:** Create new content.

**Improve:** Improve existing content.

**Expand:** Add more detail.

**Simplify:** Make instructions easier to understand.

**Analyze:** Review the current plan.

**Suggest:** Offer creative alternatives.

**Check Consistency:** Check whether characters, environments, and
visual styles remain consistent.

Important AI behavior:

The AI should not make major creative decisions without user approval.

Present generated content as suggestions that users can accept, edit, or
reject.

Avoid unnecessarily complicated professional terminology.

When using technical terminology, provide short explanations.

### 8. BEGINNER-FRIENDLY EXPERIENCE

This is one of the highest priorities.

Implement a Guided Mode and an Advanced Mode.

#### Guided Mode

-   Step-by-step instructions.
-   Simple explanations.
-   Preconfigured workflow templates.
-   Example content.
-   AI suggestions.
-   Tooltips.
-   Recommended next steps.
-   Visual progress indicators.

The application should guide beginners through the process.

For example:

> "You have created your story concept. The next recommended step is to
> define your main character."

#### Advanced Mode

-   Full visual canvas.
-   Custom node creation.
-   Flexible connections.
-   Multiple workflow branches.
-   Advanced prompt editing.
-   Detailed production controls.

Allow users to switch between modes without losing information.

### 9. WORKFLOW TEMPLATES

Provide prebuilt templates for different video categories.

Include at least:

1.  Cinematic Short Film.
2.  TikTok Viral Trend.
3.  YouTube Storytelling.
4.  Product Advertisement.
5.  Product Showcase.
6.  Educational Explainer.
7.  Tutorial Video.
8.  Anime Short Film.
9.  3D Animated Story.
10. Documentary.

Each template should contain a predefined node structure and
instructions.

Users should be able to modify templates and save their own templates.

### 10. STORYBOARD VIEW

Create a separate Storyboard View.

Users should be able to see all scenes and shots arranged in
chronological order.

Each storyboard card should display:

-   Scene number.
-   Shot number.
-   Visual reference.
-   Shot description.
-   Camera angle.
-   Camera movement.
-   Duration.
-   Main action.

Support drag-and-drop reordering.

Users should be able to switch between:

-   Workflow Canvas.
-   Storyboard.
-   Scene List.
-   Shot List.
-   Prompt Library.

All views must share the same underlying project data.

### 11. ASSET MANAGEMENT

Create an Asset Library for each project.

Users should be able to upload and organize:

-   Character reference images.
-   Environment images.
-   Moodboards.
-   Style references.
-   Product images.
-   Storyboard images.
-   Other visual references.

Allow users to attach assets to relevant nodes, scenes, characters, and
shots.

Do not require image generation.

Uploaded images should function as references for planning and
prompting.

### 12. PROMPT MANAGEMENT

Create a dedicated Prompt Library.

Every prompt should be:

-   Editable.
-   Copyable.
-   Categorized.
-   Associated with its relevant scene or asset.
-   Linked to its source node.
-   Exportable.

Include prompt categories:

-   Character.
-   Environment.
-   Visual Style.
-   Storyboard.
-   Image Generation.
-   Video Generation.
-   Camera Movement.
-   Motion.
-   Audio.

Provide a clean prompt preview interface.

Include a one-click Copy button.

### 13. PROJECT DATA AND PERSISTENCE

Projects must be saved and remain editable.

Use a structured project data model.

Recommended entities:

-   Project
-   Workflow
-   Node
-   Connection
-   Character
-   Environment
-   Scene
-   Shot
-   Asset
-   Prompt
-   Audio
-   Transition

Every node should have a unique ID.

Connections should reference node IDs.

Store node positions, sizes, content, and configuration.

Implement automatic saving and clear save-status indicators.

Use browser persistence for the initial prototype, preferably IndexedDB
or an appropriate local database.

Keep the architecture ready for future cloud database integration.

Do not make the application dependent on temporary in-memory state.

### 14. USER INTERFACE AND VISUAL DESIGN

Design direction:

-   Dark theme by default.
-   Professional creative software aesthetic.
-   Minimal visual clutter.
-   Smooth animations.
-   Rounded but restrained components.
-   Clear typography.
-   Consistent spacing.
-   Distinct node colors.
-   Intuitive icons.
-   Responsive panels.

Suggested node color categories:

  Node category   Suggested color
  --------------- -----------------
  Concept         Purple
  Story           Blue
  Character       Pink
  Environment     Green
  Visual Style    Orange
  Scene           Cyan
  Motion          Yellow
  Image Prompt    Violet
  Video Prompt    Red
  Audio           Teal
  Final Output    Neutral

The canvas should have a subtle grid background.

Nodes should have clearly visible input and output connection points.

Make the application feel like a professional creative workspace rather
than a generic chatbot.

### 15. TECHNICAL IMPLEMENTATION

Use a modern web application architecture.

Recommended technologies:

-   React.
-   TypeScript.
-   Tailwind CSS.
-   React Flow / XYFlow for the node-based workflow canvas.
-   Google's Gemini API for AI assistance.
-   IndexedDB for local project persistence.

Use modular components and maintainable code.

Separate:

-   UI components.
-   Workflow engine.
-   Project data models.
-   AI service.
-   Prompt generation logic.
-   Persistence layer.
-   Export functionality.

The AI integration should use secure API handling and should never
expose private API keys in client-side source code.

Do not use AI to perform operations that can be handled reliably with
ordinary application logic.

### 16. MVP DEVELOPMENT PRIORITIES

Build the application in functional stages.

#### Phase 1 --- Core Application

-   Dashboard.
-   Project creation.
-   Interactive node canvas.
-   Node creation, editing, deletion, and connections.
-   Basic project saving.
-   Guided Mode.
-   Example workflow.

#### Phase 2 --- Production Planning

-   Character design.
-   Environment design.
-   Story development.
-   Scene planning.
-   Shot planning.
-   Storyboard view.

#### Phase 3 --- AI Assistance

-   Gemini integration.
-   Concept development.
-   Character prompt generation.
-   Environment prompt generation.
-   Image prompt generation.
-   Video prompt generation.
-   Consistency checking.

#### Phase 4 --- Advanced Features

-   Prompt library.
-   Asset library.
-   Workflow templates.
-   Multiple output formats.
-   Advanced workflow branching.
-   Project duplication.
-   Custom node creation.

Prioritize completing a functional Phase 1 before attempting to
implement every advanced feature.

### 17. IMPORTANT IMPLEMENTATION REQUIREMENTS

Do not build a static mockup.

The application must have real functionality.

The following must work:

-   Creating projects.
-   Editing projects.
-   Adding nodes.
-   Moving nodes.
-   Connecting nodes.
-   Editing node content.
-   Deleting nodes.
-   Duplicating nodes.
-   Saving workflows.
-   Loading saved workflows.
-   Switching between workflow and storyboard views.
-   Copying prompts.
-   Exporting project data.

Use realistic sample data to demonstrate the application.

Include a sample cinematic short film project with multiple scenes,
characters, environments, and connected workflow nodes.

Do not leave buttons that appear functional but do nothing.

If a feature is not yet implemented, clearly indicate that it is a
planned feature rather than presenting it as functional.

### 18. FINAL OBJECTIVE

The final application should feel like a combination of:

-   ComfyUI's visual workflow canvas.
-   Midjourney's creative visual exploration.
-   A professional film pre-production planning tool.
-   An AI-powered creative assistant.

The main objective is to help users transform:

**A simple idea → A complete creative concept → A structured story →
Characters and environments → Scenes and shots → Storyboard →
Production-ready AI prompts.**

Remember:

This application is NOT an AI video generator.

It is a complete AI video planning and workflow design environment that
prepares users to generate videos using external AI platforms.

Focus on usability, workflow flexibility, visual clarity, project
organization, and beginner accessibility.

Build a polished, functional, extensible application rather than a
static demonstration.

------------------------------------------------------------------------

# Part 2 --- Recommended Application Interface

Use the following as the visual and interaction design direction.

The application should combine:

-   **ComfyUI-style canvas:** A node-based workspace with draggable
    nodes, connectors, zooming, panning, and workflow branches.
-   **Figma-style workspace:** Clear panels, organized assets, a
    flexible canvas, and an inspector.
-   **Professional storyboard software:** A chronological view of scenes
    and shots.
-   **Creative prompt studio:** A dedicated space for writing, refining,
    organizing, and copying prompts.

## Main Workspaces

  Workspace         Purpose
  ----------------- ----------------------------------------------
  Dashboard         Manage video projects
  Workflow Canvas   Build and connect production nodes
  Storyboard        Visualize scenes and shots chronologically
  Asset Library     Manage characters, locations, and references
  Prompt Studio     Generate and organize AI prompts

## Suggested Main Layout

1.  **Left sidebar:** Navigation and project resources.
2.  **Center canvas:** The visual workflow editor.
3.  **Right inspector:** Selected-node settings and AI assistant.
4.  **Top toolbar:** Project name, save status, undo/redo, zoom,
    preview, and export.

Keep the interface dark by default, uncluttered, and suitable for long
creative sessions.

------------------------------------------------------------------------

# Part 3 --- Example Production Workflow

## Example Project

**Title:** A Lonely Traveler Discovers a Futuristic City\
**Format:** 30-second cinematic TikTok video\
**Aspect ratio:** 9:16

The workflow could look like this:

``` text
01. IDEA
   |
   v
02. STORY DEVELOPMENT
   |
   +-----------------------+
   |                       |
   v                       v
03. CHARACTER DESIGN   04. ENVIRONMENT DESIGN
   |                       |
   +-----------+-----------+
               |
               v
       05. VISUAL STYLE
               |
               v
       06. SCENE PLANNING
               |
               v
       07. SHOT PLANNING
               |
               v
       08. MOTION DESIGN
               |
        +------+------+
        |             |
        v             v
  09. IMAGE       10. VIDEO
     PROMPTS         PROMPTS
        |             |
        +------+------+
               |
               v
       11. AUDIO DESIGN
               |
               v
       12. TRANSITIONS
               |
               v
       13. FINAL PRODUCTION
           BLUEPRINT
```

### Example Scene Breakdown

  -----------------------------------------------------------------------
  Scene                   Description             Purpose
  ----------------------- ----------------------- -----------------------
  Scene 1                 A traveler walks alone  Establish the character
                          through a dark, rainy   and mood.
                          street.                 

  Scene 2                 The traveler notices a  Introduce the
                          glowing futuristic city discovery.
                          in the distance.        

  Scene 3                 The camera follows the  Build anticipation.
                          traveler approaching    
                          the city.               

  Scene 4                 A wide cinematic view   Deliver the visual
                          reveals the futuristic  payoff.
                          skyline.                
  -----------------------------------------------------------------------

### Example Shot Breakdown

**Scene 1 --- Shot 1**

-   Duration: 5 seconds.
-   Shot type: Medium wide shot.
-   Camera angle: Eye-level.
-   Camera movement: Slow tracking shot.
-   Main action: A traveler walks forward through a rainy street.
-   Secondary motion: Rain falls, reflections shimmer on the pavement.
-   Lighting: Dim blue lighting with subtle neon reflections.
-   Mood: Lonely, mysterious, cinematic.

**Scene 2 --- Shot 1**

-   Duration: 4 seconds.
-   Shot type: Close-up.
-   Camera angle: Slight low angle.
-   Camera movement: Slow dolly-in.
-   Main action: The traveler slowly turns toward a distant light.
-   Secondary motion: Hair and clothing move gently in the wind.
-   Mood: Curiosity and wonder.

This breakdown allows the user to generate each shot separately in an
external AI video tool instead of trying to generate the entire video in
one prompt.

------------------------------------------------------------------------

# Part 4 --- Critical Product Recommendations

These are the most important product decisions to preserve during
development.

## A. Character and Environment Consistency

This is essential for AI filmmaking.

If a user creates one character, the application should help maintain
that character's identity across all scenes.

For example, a character should have one reusable master profile
containing:

-   Physical appearance.
-   Facial features.
-   Hairstyle.
-   Clothing.
-   Accessories.
-   Body type.
-   Other distinctive visual details.

Scenes should reference that master profile instead of requiring users
to rewrite the entire character description.

The same principle should apply to environments and visual styles.

**Important:** Reusing a prompt description improves planning
consistency, but it cannot guarantee that an external image or video
generator will reproduce an identical character. The application should
also support reusable reference images and tool-specific reference
instructions.

## B. Scene-to-Shot Breakdown

Do not create one massive video prompt for an entire 30-second video.

Use this hierarchy:

``` text
One Video
  └── Multiple Scenes
        └── Multiple Shots
              └── Individual Generation Prompts
```

Each shot should have a clear visual purpose and specific instructions.

This gives users greater control when generating individual clips in
external AI tools.

## C. Separate Planning from Generation

Keep this application focused on planning.

Do not spend development resources implementing video rendering, video
generation, or complex generation infrastructure.

The application's value is its ability to organize creative decisions
and produce consistent, reusable production instructions.

## D. Make Guided Mode the Default

The Workflow Canvas should be the heart of the application, but Guided
Mode should be the default experience.

Beginners should be able to follow a recommended sequence and understand
what each stage does.

Experienced creators should be able to switch to Advanced Mode and use
the full node canvas.

## E. Keep Project Data Connected Across Views

The Workflow Canvas, Storyboard, Scene List, Shot List, and Prompt
Library must use the same underlying project data.

Editing a scene in one view should update the corresponding information
in the other views.

Avoid creating separate copies of the same information that can become
inconsistent.

------------------------------------------------------------------------

# Part 5 --- Recommended Development Strategy

Do not ask Google AI Studio to build every feature perfectly in one
attempt.

Build the application in stages. After each stage, test the actual
functionality before moving on.

Use the following follow-up prompts sequentially.

## Follow-up 1 --- Build the Core Canvas

``` text
Focus exclusively on Phase 1 of the project.

Build a functional application shell with:
- Dashboard.
- Project creation.
- Interactive node-based workflow canvas.
- Node creation, editing, deletion, duplication, and movement.
- Node connections.
- Zoom and pan.
- Mini-map.
- Undo and redo.
- Guided Mode and Advanced Mode.
- A realistic example workflow.

Use React Flow / XYFlow if appropriate.

Do not build a static mockup. All visible core interactions must work.

Prioritize a reliable architecture and clean code.
```

## Follow-up 2 --- Implement Project Persistence

``` text
Now implement reliable project persistence.

Requirements:
- Save projects locally using IndexedDB.
- Load existing projects.
- Automatically save changes.
- Persist node positions and connections.
- Persist node content and settings.
- Support project duplication and deletion.
- Show clear save-status indicators.
- Recover saved projects after refreshing the browser.

Do not break existing canvas functionality.
```

## Follow-up 3 --- Build Production Planning Nodes

``` text
Implement the production planning system.

Add:
- Idea / Concept.
- Story Development.
- Character Design.
- Environment Design.
- Visual Style.
- Scene Planning.
- Shot Planning.
- Motion / Action Design.

Each node must have structured editable fields.

Support reusable character and environment profiles.

Allow scenes and shots to reference existing character, environment, and style profiles.

Ensure all changes persist and remain synchronized with the workflow canvas.
```

## Follow-up 4 --- Implement Storyboard

``` text
Build a dedicated Storyboard View.

Requirements:
- Display scenes in chronological order.
- Display shots within each scene.
- Show visual references and shot descriptions.
- Show camera angles, camera movements, and duration.
- Support drag-and-drop reordering.
- Allow users to edit scenes and shots.
- Keep all storyboard data synchronized with the workflow canvas.

Add navigation between Workflow Canvas, Storyboard, Scene List, and Shot List.
```

## Follow-up 5 --- Integrate Gemini AI Assistant

``` text
Integrate Google's Gemini API into the application.

The AI assistant must understand the current project and selected node context.

Implement:
- Generate.
- Improve.
- Expand.
- Simplify.
- Analyze.
- Suggest.
- Check Consistency.

AI-generated content must appear as editable suggestions.

Users must be able to accept, edit, or reject suggestions.

Do not overwrite existing project content without explicit user approval.

Keep API credentials secure. Never expose private API keys in client-side source code.
```

## Follow-up 6 --- Build Prompt Studio

``` text
Implement the Prompt Studio.

Generate structured prompts using information from connected project nodes.

Support:
- Character reference prompts.
- Environment prompts.
- Visual style prompts.
- Storyboard image prompts.
- Image generation prompts.
- Video generation prompts.
- Camera movement instructions.
- Motion instructions.
- Audio direction.

Provide editable prompt outputs for Runway, Kling, Veo, Sora, Higgsfield, and a generic format.

Do not assume all platforms support the same parameters or prompting syntax.

Allow copying individual prompts and exporting the complete prompt collection.
```

## Follow-up 7 --- Implement Export and Final Blueprint

``` text
Build the Final Production Blueprint system.

Compile:
- Project overview.
- Creative concept.
- Story synopsis.
- Character profiles.
- Environment profiles.
- Visual style guide.
- Scene breakdown.
- Shot list.
- Storyboard descriptions.
- Image prompts.
- Video prompts.
- Motion instructions.
- Audio instructions.
- Transition instructions.
- Production notes.

Support export to:
- Markdown.
- JSON.
- TXT.
- PDF.

Ensure exported data is complete, structured, readable, and consistent with the project.

Add copy buttons for individual sections and prompts.
```

## Follow-up 8 --- Final Quality Assurance

``` text
Perform a comprehensive functionality and usability review.

Test:
- Project creation and editing.
- Node creation and deletion.
- Node connections.
- Workflow branching.
- Node duplication.
- Undo and redo.
- Project saving and loading.
- Browser refresh recovery.
- Character consistency references.
- Environment references.
- Scene and shot relationships.
- Storyboard synchronization.
- Prompt generation.
- Prompt copying.
- Export functionality.
- Guided Mode and Advanced Mode.

Fix broken interactions, data synchronization issues, layout problems, and runtime errors.

Remove or clearly label nonfunctional controls.

Do not redesign working features unnecessarily.

Prioritize reliability, beginner usability, and data integrity.
```

------------------------------------------------------------------------

# Part 6 --- Definition of a Successful MVP

Before expanding into advanced functionality, the first version should
meet these criteria:

  Requirement          Expected result
  -------------------- ---------------------------------------------------
  Create project       User can create a video planning project.
  Workflow canvas      User can add, move, and connect nodes.
  Edit nodes           User can edit structured content.
  Workflow branching   Nodes can connect to multiple relevant nodes.
  Save project         Projects survive browser refreshes.
  Load project         Previously saved work can be reopened.
  Guided Mode          Beginners receive clear next-step guidance.
  Example project      A sample workflow demonstrates the system.
  Export               Project data can be exported as JSON or Markdown.

Only after these features work reliably should the project move toward
advanced AI assistance and production features.

------------------------------------------------------------------------

# Final Product Vision

The application should help users transform:

**A simple idea → A complete creative concept → A structured story →
Characters and environments → Scenes and shots → Storyboard →
Production-ready AI prompts.**

It is not another AI video generator.

It is a visual AI video planning and workflow design environment that
helps creators think, organize, plan, and prepare before generating
videos with external AI platforms.
