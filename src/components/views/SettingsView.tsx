import type {
  AspectRatio,
  ProductionComplexity,
  StudioSettings,
  VideoCategory,
  VideoProject,
  VisualStylePreset,
} from '../../types/studio';

interface SettingsViewProps {
  project: VideoProject;
  settings: StudioSettings;
  onUpdateProjectMeta: (partial: Partial<VideoProject>) => void;
  onUpdateSettings: (partial: Partial<StudioSettings>) => void;
}

const CATEGORIES: VideoCategory[] = [
  'Cinematic Short Film',
  'TikTok / Reels / Shorts',
  'YouTube Video',
  'Advertisement / Commercial',
  'Product Showcase',
  'Educational Video',
  'Tutorial / Explainer',
  'Music Video',
  'Animation',
  'Storytelling / Documentary',
  'AI Character Content',
  'Other / Custom',
];

const ASPECT_RATIOS: Array<{ value: AspectRatio; label: string }> = [
  { value: '16:9', label: '16:9 — YouTube / Landscape' },
  { value: '9:16', label: '9:16 — TikTok / Reels / Shorts' },
  { value: '1:1', label: '1:1 — Square content' },
  { value: '4:5', label: '4:5 — Social media portrait' },
  { value: '21:9', label: '21:9 — Cinematic widescreen' },
];

const VISUAL_STYLES: VisualStylePreset[] = [
  'Realistic',
  'Photorealistic',
  'Cinematic',
  'Anime',
  '3D Animation',
  'Pixar-inspired 3D aesthetic',
  'Cartoon',
  'Documentary',
  'Cyberpunk',
  'Fantasy',
  'Vintage',
  'Commercial photography',
  'Minimalist',
  'Custom style',
];

const inputCls =
  'w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2 text-xs text-slate-100 focus:border-[#818CF8] focus:outline-none';

export function SettingsView({
  project,
  settings,
  onUpdateProjectMeta,
  onUpdateSettings,
}: SettingsViewProps) {
  return (
    <div className="h-full overflow-y-auto bg-[#0B0D11] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[860px] space-y-6 sm:space-y-8">
        <div className="border-b border-white/[0.08] pb-4 sm:pb-5">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            Project & Workspace Settings
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Configure metadata for "{project.title}" and customize your canvas and default prompt tools.
          </p>
        </div>

        {/* Active Project Settings */}
        <section className="rounded-xl border border-white/[0.08] bg-[#12151C] p-4 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Current Project Metadata
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="set-title" className="block text-xs font-medium text-slate-300 mb-1">
                Project Title
              </label>
              <input
                id="set-title"
                value={project.title}
                onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="set-cat" className="block text-xs font-medium text-slate-300 mb-1">
                Video Category
              </label>
              <select
                id="set-cat"
                value={project.category}
                onChange={(e) =>
                  onUpdateProjectMeta({ category: e.target.value as VideoCategory })
                }
                className={inputCls}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="set-ar" className="block text-xs font-medium text-slate-300 mb-1">
                Aspect Ratio
              </label>
              <select
                id="set-ar"
                value={project.aspectRatio}
                onChange={(e) =>
                  onUpdateProjectMeta({ aspectRatio: e.target.value as AspectRatio })
                }
                className={inputCls}
              >
                {ASPECT_RATIOS.map((ar) => (
                  <option key={ar.value} value={ar.value}>{ar.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="set-dur" className="block text-xs font-medium text-slate-300 mb-1">
                Estimated Duration (seconds)
              </label>
              <input
                id="set-dur"
                type="number"
                min={5}
                value={project.estimatedDurationSec}
                onChange={(e) =>
                  onUpdateProjectMeta({ estimatedDurationSec: Number(e.target.value) || 30 })
                }
                className={`${inputCls} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="set-style" className="block text-xs font-medium text-slate-300 mb-1">
                Preferred Visual Style
              </label>
              <select
                id="set-style"
                value={project.preferredVisualStyle}
                onChange={(e) =>
                  onUpdateProjectMeta({
                    preferredVisualStyle: e.target.value as VisualStylePreset,
                  })
                }
                className={inputCls}
              >
                {VISUAL_STYLES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="set-comp" className="block text-xs font-medium text-slate-300 mb-1">
                Production Complexity
              </label>
              <select
                id="set-comp"
                value={project.complexity}
                onChange={(e) =>
                  onUpdateProjectMeta({
                    complexity: e.target.value as ProductionComplexity,
                  })
                }
                className={inputCls}
              >
                <option value="Beginner">Beginner</option>
                <option value="Standard">Standard</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="set-concept" className="block text-xs font-medium text-slate-300 mb-1">
              Initial Video Concept
            </label>
            <textarea
              id="set-concept"
              rows={3}
              value={project.concept}
              onChange={(e) => onUpdateProjectMeta({ concept: e.target.value })}
              className={inputCls}
            />
          </div>
        </section>

        {/* Workspace Preferences */}
        <section className="rounded-xl border border-white/[0.08] bg-[#12151C] p-4 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Canvas Preferences
          </h2>

          <div className="space-y-2.5">
            {(
              [
                ['autoSave', 'Auto-save workflow changes to IndexedDB'],
                ['snapToGrid', 'Snap nodes to canvas grid while dragging'],
                ['showMiniMap', 'Show mini-map navigator on workflow canvas'],
                ['showEdgeLabels', 'Display semantic labels on workflow connections'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#0B0D11] px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) => onUpdateSettings({ [key]: e.target.checked })}
                  className="h-4 w-4 accent-[#6366F1]"
                />
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
