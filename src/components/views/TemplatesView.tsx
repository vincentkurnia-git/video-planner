import { useState } from 'react';
import { BookmarkPlus, Check, Layers, Trash2 } from 'lucide-react';
import type { VideoProject, WorkflowTemplate } from '../../types/studio';

interface TemplatesViewProps {
  templates: WorkflowTemplate[];
  activeProject: VideoProject;
  onUseTemplate: (template: WorkflowTemplate) => void;
  onSaveCurrentAsTemplate: (name: string, description: string) => void;
  onDeleteCustomTemplate: (templateId: string) => void;
}

export function TemplatesView({
  templates,
  activeProject,
  onUseTemplate,
  onSaveCurrentAsTemplate,
  onDeleteCustomTemplate,
}: TemplatesViewProps) {
  const [filter, setFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [tplName, setTplName] = useState(`${activeProject.title} Template`);
  const [tplDesc, setTplDesc] = useState(activeProject.concept || 'Custom reusable workflow blueprint.');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const visible = templates.filter((t) => {
    if (filter === 'builtin') return !t.isCustom;
    if (filter === 'custom') return Boolean(t.isCustom);
    return true;
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim()) return;
    onSaveCurrentAsTemplate(tplName.trim(), tplDesc.trim());
    setShowSaveForm(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0B0D11] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1160px] space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5 sm:pb-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              Workflow Templates
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-400">
              Launch a complete pre-connected production workflow for your video format, or save your current canvas as a reusable studio template.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSaveForm((v) => !v)}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            Save Current Workflow as Template
          </button>
        </div>

        {savedFeedback && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Custom template saved to your local library.</span>
          </div>
        )}

        {showSaveForm && (
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-[#818CF8]/40 bg-[#12151C] p-5 space-y-4"
          >
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Save "{activeProject.title}" as Reusable Template
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="custom-tpl-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Template Name
                </label>
                <input
                  id="custom-tpl-name"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2 text-xs text-slate-100 focus:border-[#818CF8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="custom-tpl-desc" className="block text-xs font-medium text-slate-300 mb-1">
                  Short Description
                </label>
                <input
                  id="custom-tpl-desc"
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2 text-xs text-slate-100 focus:border-[#818CF8] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#6366F1] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#5558E6]"
              >
                Save Template
              </button>
              <button
                type="button"
                onClick={() => setShowSaveForm(false)}
                className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 rounded-lg bg-[#12151C] p-1 border border-white/[0.08] w-fit">
          {(
            [
              { id: 'all', label: `All Templates (${templates.length})` },
              { id: 'builtin', label: 'Prebuilt (10)' },
              { id: 'custom', label: `My Custom (${templates.filter((t) => t.isCustom).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#12151C] p-5 hover:border-white/[0.16] transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-400 tabular-nums">
                  <span>{tpl.category}</span>
                  <span>
                    {tpl.aspectRatio} · {tpl.estimatedDurationSec}s
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {tpl.name}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">{tpl.description}</p>
                <p className="text-[11px] leading-relaxed text-slate-400 border-t border-white/[0.06] pt-2.5">
                  Beginner tip: {tpl.beginnerTip}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 tabular-nums">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {tpl.nodes.length} nodes · {tpl.edges.length} links
                </span>
                <div className="flex items-center gap-1.5">
                  {tpl.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTemplate(tpl.id)}
                      aria-label={`Delete custom template ${tpl.name}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="rounded-lg bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-[#6366F1] hover:text-white transition-colors whitespace-nowrap"
                  >
                    Use Template
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
