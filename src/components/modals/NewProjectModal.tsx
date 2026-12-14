import { useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import type {
  AspectRatio,
  ProductionComplexity,
  VideoCategory,
  VisualStylePreset,
  WorkflowTemplate,
} from '../../types/studio';

export interface NewProjectDraft {
  title: string;
  category: VideoCategory;
  concept: string;
  targetPlatform: string;
  targetAudience: string;
  preferredVisualStyle: VisualStylePreset;
  estimatedDurationSec: number;
  aspectRatio: AspectRatio;
  language: string;
  complexity: ProductionComplexity;
  templateId: string; // 'blank' or template.id
}

interface NewProjectModalProps {
  templates: WorkflowTemplate[];
  onClose: () => void;
  onCreate: (draft: NewProjectDraft) => void;
}

const VIDEO_CATEGORIES: VideoCategory[] = [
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
  { value: '16:9', label: '16:9 — Landscape' },
  { value: '9:16', label: '9:16 — Vertical (Reels / TikTok)' },
  { value: '1:1', label: '1:1 — Square' },
  { value: '4:5', label: '4:5 — Social Portrait' },
  { value: '21:9', label: '21:9 — Cinematic Widescreen' },
];

const VISUAL_STYLES: VisualStylePreset[] = [
  'Cinematic',
  'Photorealistic',
  'Realistic',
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
  'w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none';

export function NewProjectModal({ templates, onClose, onCreate }: NewProjectModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VideoCategory>('Cinematic Short Film');
  const [concept, setConcept] = useState('');
  const [targetPlatform, setTargetPlatform] = useState('YouTube / Social Video');
  const [targetAudience, setTargetAudience] = useState('General creative audience');
  const [preferredVisualStyle, setPreferredVisualStyle] = useState<VisualStylePreset>('Cinematic');
  const [estimatedDurationSec, setEstimatedDurationSec] = useState(30);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [language, setLanguage] = useState('English');
  const [complexity, setComplexity] = useState<ProductionComplexity>('Beginner');
  const [templateId, setTemplateId] = useState<string>('blank');
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setValidationError('Please enter a project title to create your concept.');
      return;
    }
    setValidationError(null);
    onCreate({
      title: title.trim(),
      category,
      concept: concept.trim(),
      targetPlatform: targetPlatform.trim() || 'Multi-platform',
      targetAudience: targetAudience.trim() || 'General viewers',
      preferredVisualStyle,
      estimatedDurationSec: Math.max(5, estimatedDurationSec),
      aspectRatio,
      language: language.trim() || 'English',
      complexity,
      templateId,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-sm"
    >
      <div className="pb-safe flex max-h-[92dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-white/[0.12] bg-[#12151C] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2
              id="new-project-modal-title"
              className="font-display text-base font-semibold text-slate-100"
            >
              New Video Concept
            </h2>
            <p className="text-xs text-slate-400">
              Starts with a clean, empty canvas so you can build from scratch.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new project modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {validationError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {validationError}
            </div>
          )}

          <div>
            <label htmlFor="np-title" className="block text-xs font-medium text-slate-200 mb-1">
              Project Title *
            </label>
            <input
              id="np-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Rainy Neon Ramen Commercial"
              className={inputCls}
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="np-concept" className="block text-xs font-medium text-slate-200 mb-1">
              Video Concept
            </label>
            <textarea
              id="np-concept"
              rows={2}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Describe your video idea in 1–2 sentences..."
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="np-aspect" className="block text-xs font-medium text-slate-200 mb-1">
                Aspect Ratio
              </label>
              <select
                id="np-aspect"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className={inputCls}
              >
                {ASPECT_RATIOS.map((ar) => (
                  <option key={ar.value} value={ar.value}>{ar.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="np-style" className="block text-xs font-medium text-slate-200 mb-1">
                Visual Style
              </label>
              <select
                id="np-style"
                value={preferredVisualStyle}
                onChange={(e) => setPreferredVisualStyle(e.target.value as VisualStylePreset)}
                className={inputCls}
              >
                {VISUAL_STYLES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="np-template" className="block text-xs font-medium text-slate-200 mb-1">
              Starting Canvas
            </label>
            <select
              id="np-template"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              className={inputCls}
            >
              <option value="blank">Clean blank canvas (0 nodes)</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  Template: {tpl.name} ({tpl.aspectRatio})
                </option>
              ))}
            </select>
          </div>

          {/* Optional extra settings tucked neatly */}
          <div className="border-t border-white/[0.07] pt-3">
            <button
              type="button"
              onClick={() => setShowMoreOptions((v) => !v)}
              aria-expanded={showMoreOptions}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
            >
              <span>More options (category, duration, audience)</span>
              {showMoreOptions ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {showMoreOptions && (
              <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="np-category" className="block text-xs font-medium text-slate-300 mb-1">
                    Video Category
                  </label>
                  <select
                    id="np-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as VideoCategory)}
                    className={inputCls}
                  >
                    {VIDEO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="np-dur" className="block text-xs font-medium text-slate-300 mb-1">
                    Duration (sec)
                  </label>
                  <input
                    id="np-dur"
                    type="number"
                    min={5}
                    max={600}
                    value={estimatedDurationSec}
                    onChange={(e) => setEstimatedDurationSec(Number(e.target.value) || 30)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>

                <div>
                  <label htmlFor="np-platform" className="block text-xs font-medium text-slate-300 mb-1">
                    Target Platform
                  </label>
                  <input
                    id="np-platform"
                    value={targetPlatform}
                    onChange={(e) => setTargetPlatform(e.target.value)}
                    placeholder="YouTube, TikTok, Reels..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="np-audience" className="block text-xs font-medium text-slate-300 mb-1">
                    Target Audience
                  </label>
                  <input
                    id="np-audience"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="np-lang" className="block text-xs font-medium text-slate-300 mb-1">
                    Language
                  </label>
                  <input
                    id="np-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="np-complexity" className="block text-xs font-medium text-slate-300 mb-1">
                    Complexity
                  </label>
                  <select
                    id="np-complexity"
                    value={complexity}
                    onChange={(e) => setComplexity(e.target.value as ProductionComplexity)}
                    className={inputCls}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Standard">Standard</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.1] px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="create-project-submit"
              className="rounded-lg bg-[#6366F1] px-5 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors"
            >
              Create Concept
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
