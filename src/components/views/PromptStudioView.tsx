import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  SavedPromptOverride,
  VideoProject,
} from '../../types/studio';
import { buildProjectPromptLibrary } from '../../engine/promptCompiler';
import { resolveNodeImage } from '../../engine/workflowEngine';
import { mapGeneratedPromptsToSavedItems } from '../../engine/conceptPromptPayload';
import { exportAiConceptMarkdown } from '../../engine/aiConceptExporter';
import { generateConceptPrompts } from '../../services/aiService';

interface PromptStudioViewProps {
  project: VideoProject;
  autoGenerateSignal?: number;
  onSavePromptOverride: (item: SavedPromptOverride) => void;
  onSaveGeneratedPrompts: (items: SavedPromptOverride[]) => void;
  onInspectNode: (nodeId: string) => void;
}

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function PromptStudioView({
  project,
  autoGenerateSignal = 0,
  onSavePromptOverride,
  onSaveGeneratedPrompts,
  onInspectNode,
}: PromptStudioViewProps) {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  // AI Concept -> Prompts state
  const [extraDirection, setExtraDirection] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [conceptSummary, setConceptSummary] = useState<string | null>(null);
  const [lastGeneratedCount, setLastGeneratedCount] = useState<number>(0);
  const lastHandledSignalRef = useRef<number>(0);

  const attachedImageCount = useMemo(
    () =>
      project.nodes.reduce(
        (count, node) => (resolveNodeImage(node, project.assets) ? count + 1 : count),
        0
      ),
    [project.nodes, project.assets]
  );

  const allPrompts = useMemo(
    () => buildProjectPromptLibrary(project),
    [project]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allPrompts;
    return allPrompts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.promptText.toLowerCase().includes(q) ||
        p.sceneRef.toLowerCase().includes(q)
    );
  }, [allPrompts, search]);

  const handleGenerateWithAi = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await generateConceptPrompts({
        project,
        extraDirection,
      });
      setConceptSummary(result.conceptSummary || null);
      const savedItems = mapGeneratedPromptsToSavedItems(result.prompts);
      setLastGeneratedCount(savedItems.length);
      onSaveGeneratedPrompts(savedItems);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not generate prompts with AI. Please try again.'
      );
    } finally {
      setAiLoading(false);
    }
  }, [project, extraDirection, onSaveGeneratedPrompts]);

  // Auto-run once when user clicks "Generate Prompts" from the canvas bottom dock
  useEffect(() => {
    if (autoGenerateSignal > 0 && autoGenerateSignal !== lastHandledSignalRef.current) {
      lastHandledSignalRef.current = autoGenerateSignal;
      void handleGenerateWithAi();
    }
  }, [autoGenerateSignal, handleGenerateWithAi]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleExportAiConceptFile = () => {
    const slug =
      project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'video-concept';
    const content = exportAiConceptMarkdown(project);
    downloadTextFile(`${slug}-ai-concept-handoff.md`, content, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0B0D11] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1040px] space-y-5 sm:space-y-6">
        {/* Clean Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-4 border-b border-white/[0.08] pb-4 sm:pb-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              Prompts
            </h1>
            <p className="max-w-2xl text-xs text-slate-400 leading-relaxed">
              Generate ready-to-use image and video prompts from your panels, concept nodes, and uploaded images.
            </p>
          </div>
          <button
            type="button"
            data-testid="prompts-export-ai-file-btn"
            onClick={handleExportAiConceptFile}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#12151C] px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-200 hover:border-white/[0.24] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
            Export AI File (.md)
          </button>
        </div>

        {/* AI Concept-to-Prompt Generator Card */}
        <section
          data-testid="ai-concept-prompt-panel"
          className="rounded-xl border border-[#818CF8]/25 bg-[#12151C] p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3.5 sm:gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-[#818CF8]" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Generate Prompts from Concept with AI
                </h2>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Reads your{' '}
                {(project.panels?.length ?? 0) > 0 ? (
                  <>
                    <span className="font-semibold text-slate-200 tabular-nums">{project.panels?.length}</span>{' '}
                    sequential {project.panels?.length === 1 ? 'panel' : 'panels'},{' '}
                  </>
                ) : null}
                <span className="font-semibold text-slate-200 tabular-nums">{project.nodes.length}</span> concept{' '}
                {project.nodes.length === 1 ? 'node' : 'nodes'}
                {attachedImageCount > 0 ? (
                  <>
                    {' '}and <span className="font-semibold text-slate-200 tabular-nums">{attachedImageCount}</span> reference{' '}
                    {attachedImageCount === 1 ? 'image' : 'images'}
                  </>
                ) : null}{' '}
                to write general image & video prompts ({project.aspectRatio}).
              </p>
            </div>

            <button
              type="button"
              data-testid="ai-generate-prompts-btn"
              onClick={handleGenerateWithAi}
              disabled={aiLoading}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#5558E6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Generating prompts...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Generate Prompts with AI
                </>
              )}
            </button>
          </div>

          <div>
            <input
              type="text"
              aria-label="Optional creative direction for AI prompts"
              value={extraDirection}
              onChange={(e) => setExtraDirection(e.target.value)}
              placeholder="Optional direction (e.g., moody handheld camera, slow-motion rain)..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D11] px-3 py-2.5 sm:py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none"
            />
          </div>

          {aiError && (
            <div
              role="alert"
              data-testid="ai-generate-prompts-error"
              className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
              <span>{aiError}</span>
            </div>
          )}

          {conceptSummary && !aiError && (
            <div
              data-testid="ai-concept-summary"
              className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-100"
            >
              <span className="font-semibold text-emerald-300">
                Generated {lastGeneratedCount} prompts:{' '}
              </span>
              {conceptSummary}
            </div>
          )}
        </section>

        {/* Optional Search when there are many prompts */}
        {allPrompts.length > 4 && (
          <div className="flex justify-end">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                aria-label="Search prompts"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search prompts..."
                className="w-full rounded-lg border border-white/[0.1] bg-[#12151C] py-2 sm:py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Prompt Cards */}
        <div className="space-y-4">
          {filtered.map((entry) => {
            const isEditing = editingId === entry.id;
            const isAiGenerated = entry.id.startsWith('ai-concept-prompt-');
            return (
              <article
                key={entry.id}
                data-testid={isAiGenerated ? 'ai-generated-prompt-card' : 'prompt-card'}
                className={`rounded-xl border bg-[#12151C] p-4 sm:p-5 space-y-3 ${
                  isAiGenerated ? 'border-[#818CF8]/30' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-400">
                      {isAiGenerated && (
                        <>
                          <span className="inline-flex items-center gap-1 text-indigo-300">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            AI Generated
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{entry.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-indigo-300">{entry.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.sceneRef}</span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      {entry.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {entry.sourceNodeId && (
                      <button
                        type="button"
                        onClick={() => onInspectNode(entry.sourceNodeId)}
                        className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] px-2.5 py-1 text-[11px] text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        Source
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingId(null);
                        } else {
                          setEditingId(entry.id);
                          setDraftText(entry.promptText);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] px-2.5 py-1 text-[11px] text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      {isEditing ? 'Cancel' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(entry.id, entry.promptText)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#6366F1] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      aria-label={`Edit prompt ${entry.title}`}
                      rows={5}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      className="w-full rounded-lg border border-[#818CF8]/50 bg-[#0B0D11] p-3 text-[13px] leading-relaxed text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onSavePromptOverride({
                          id: entry.id,
                          sourceNodeId: entry.sourceNodeId,
                          category: entry.category,
                          title: entry.title,
                          platform: entry.platform,
                          promptText: draftText,
                          negativeText: entry.negativeText,
                          sceneRef: entry.sceneRef,
                          updatedAt: new Date().toISOString(),
                          isCustom: isAiGenerated || !entry.sourceNodeId,
                        });
                        setEditingId(null);
                      }}
                      className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-white/[0.06] bg-[#0B0D11] p-3.5 text-[13px] leading-relaxed text-slate-200">
                    {entry.promptText}
                  </pre>
                )}

                {(entry.negativeText || entry.referenceNotes) && (
                  <div className="grid grid-cols-1 gap-2 text-[11px] text-slate-400 md:grid-cols-2">
                    {entry.negativeText && (
                      <div>
                        <span className="font-medium text-slate-300">Avoid: </span>
                        {entry.negativeText}
                      </div>
                    )}
                    {entry.referenceNotes && (
                      <div>
                        <span className="font-medium text-slate-300">Continuity: </span>
                        {entry.referenceNotes}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {filtered.length === 0 && !aiLoading && (
            <div className="rounded-xl border border-dashed border-white/[0.12] p-10 text-center space-y-2">
              <p className="text-xs text-slate-300">No prompts generated yet.</p>
              <p className="text-xs text-slate-500">
                Click "Generate Prompts with AI" above to turn your concept into ready-to-use image and video prompts.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
