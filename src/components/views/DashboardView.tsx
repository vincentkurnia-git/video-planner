import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { VideoCategory, VideoProject, WorkflowTemplate } from '../../types/studio';

interface DashboardViewProps {
  mode: 'dashboard' | 'projects';
  projects: VideoProject[];
  activeProjectId: string;
  templates: WorkflowTemplate[];
  onOpenProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onStartNewProject: () => void;
  onCreateFromTemplate: (template: WorkflowTemplate) => void;
  onViewAllTemplates: () => void;
}

export function DashboardView({
  mode,
  projects,
  activeProjectId,
  templates,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onStartNewProject,
  onCreateFromTemplate,
  onViewAllTemplates,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | VideoCategory>('All');

  const categories = useMemo(() => {
    const set = new Set<VideoCategory>(projects.map((p) => p.category));
    return ['All', ...Array.from(set)] as Array<'All' | VideoCategory>;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.concept.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [projects, search, categoryFilter]);

  const totalScenes = projects.reduce(
    (sum, p) => sum + p.nodes.filter((n) => n.category === 'scene').length,
    0
  );
  const totalShots = projects.reduce(
    (sum, p) => sum + p.nodes.filter((n) => n.category === 'shot').length,
    0
  );

  return (
    <div className="h-full overflow-y-auto bg-[#0B0D11] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1160px] space-y-8 sm:space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5 sm:pb-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              {mode === 'dashboard' ? 'Production Studio Dashboard' : 'My Video Projects'}
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-400 leading-relaxed">
              Plan stories, reusable characters, locations, shots, and platform-ready AI prompts before generating clips in Runway, Kling, Veo, Sora, Higgsfield, or Midjourney.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewProject}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Project
          </button>
        </div>

        {/* Clean Summary Metrics Strip (Dashboard only) */}
        {mode === 'dashboard' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#12151C] px-5 py-4">
              <div className="text-xs text-slate-400">Saved Projects</div>
              <div className="mt-1 font-display text-2xl font-semibold text-slate-100 tabular-nums">
                {projects.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Stored locally in browser IndexedDB
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#12151C] px-5 py-4">
              <div className="text-xs text-slate-400">Planned Scenes & Shots</div>
              <div className="mt-1 font-display text-2xl font-semibold text-slate-100 tabular-nums">
                {totalScenes} / {totalShots}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Synchronized across canvas and storyboard
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#12151C] px-5 py-4">
              <div className="text-xs text-slate-400">Workflow Templates</div>
              <div className="mt-1 font-display text-2xl font-semibold text-slate-100 tabular-nums">
                {templates.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Ready-to-customize production structures
              </div>
            </div>
          </div>
        )}

        {/* Search & Filter Row */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {mode === 'dashboard' ? 'Recent Projects' : 'All Projects'}
            </h2>
            <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  aria-label="Search projects"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter projects..."
                  className="w-full rounded-lg border border-white/[0.1] bg-[#12151C] py-2 sm:py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none"
                />
              </div>
              <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#12151C] p-1 border border-white/[0.08]">
                {categories.slice(0, 5).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === cat
                        ? 'bg-[#6366F1] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#12151C]/60 p-10 text-center space-y-3">
              <p className="font-display text-sm font-semibold text-slate-200">
                No matching projects found
              </p>
              <p className="text-xs text-slate-400">
                Try clearing your filter or create a fresh video production workflow.
              </p>
              <button
                type="button"
                onClick={onStartNewProject}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white hover:bg-[#5558E6]"
              >
                <Plus className="h-3.5 w-3.5" /> Create Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project) => {
                const isActive = project.id === activeProjectId;
                const sceneCount = project.nodes.filter((n) => n.category === 'scene').length;
                const shotCount = project.nodes.filter((n) => n.category === 'shot').length;
                const updatedDate = new Date(project.updatedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div
                    key={project.id}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                      isActive
                        ? 'border-[#818CF8]/60 bg-[#151924]'
                        : 'border-white/[0.08] bg-[#12151C] hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="truncate">{project.category}</span>
                        <span className="font-medium tabular-nums shrink-0">
                          {project.aspectRatio} · {project.estimatedDurationSec}s
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-100 leading-snug">
                        {project.title}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {project.concept || 'No concept description yet.'}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-white/[0.06] pt-3.5">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 tabular-nums">
                        <span>
                          {project.nodes.length} nodes · {sceneCount} scenes · {shotCount} shots
                        </span>
                        <span>Updated {updatedDate}</span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.07] px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-[#6366F1] hover:text-white transition-colors whitespace-nowrap"
                        >
                          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          {isActive ? 'Open Canvas' : 'Open Project'}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(project.id)}
                            aria-label={`Duplicate ${project.title}`}
                            title="Duplicate project"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-white/[0.07] hover:text-slate-100 transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {projects.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteProject(project.id)}
                              aria-label={`Delete ${project.title}`}
                              title="Delete project"
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick-Start Templates Section on Dashboard */}
        {mode === 'dashboard' && (
          <div className="space-y-4 border-t border-white/[0.08] pt-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Start From a Guided Workflow Template
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Pre-connected nodes for popular formats so beginners can start immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={onViewAllTemplates}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
              >
                Browse all {templates.length} templates
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {templates.slice(0, 3).map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#12151C] p-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-slate-400 tabular-nums">
                      {tpl.category} · {tpl.aspectRatio} · {tpl.estimatedDurationSec}s
                    </div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      {tpl.name}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-400">{tpl.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreateFromTemplate(tpl)}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#818CF8] hover:text-white transition-colors"
                  >
                    Use Template
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
