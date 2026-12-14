import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import type { VideoProject } from '../../types/studio';
import {
  exportAiConceptJson,
  exportAiConceptMarkdown,
} from '../../engine/aiConceptExporter';
import {
  buildHermesInstallCommands,
  buildHermesMcpConfigYaml,
  buildHermesSkillMarkdown,
} from '../../engine/hermesPackage';
import { resolveNodeImage } from '../../engine/workflowEngine';

interface BlueprintExportViewProps {
  project: VideoProject;
}

type HermesTab = 'config' | 'skill' | 'cli';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BlueprintExportView({ project }: BlueprintExportViewProps) {
  const [aiPreviewFormat, setAiPreviewFormat] = useState<'md' | 'json'>('md');
  const [includeInlineImagesInJson, setIncludeInlineImagesInJson] = useState(false);
  const [copiedFullAi, setCopiedFullAi] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  // Hermes Agent integration state
  const [hermesTab, setHermesTab] = useState<HermesTab>('config');
  const [copiedHermes, setCopiedHermes] = useState(false);
  const [syncingHermes, setSyncingHermes] = useState(false);
  const [hermesSyncState, setHermesSyncState] = useState<string | null>(null);
  const [hermesSyncError, setHermesSyncError] = useState<string | null>(null);

  const appOrigin = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'http://localhost:3000';
  }, []);

  const aiMarkdown = useMemo(
    () => exportAiConceptMarkdown(project),
    [project]
  );

  const aiJson = useMemo(
    () =>
      exportAiConceptJson(project, {
        includeInlineImages: includeInlineImagesInJson,
      }),
    [project, includeInlineImagesInJson]
  );

  const hermesConfigYaml = useMemo(
    () => buildHermesMcpConfigYaml(appOrigin),
    [appOrigin]
  );

  const hermesSkillMd = useMemo(
    () => buildHermesSkillMarkdown(appOrigin),
    [appOrigin]
  );

  const hermesCliScript = useMemo(
    () => buildHermesInstallCommands(appOrigin),
    [appOrigin]
  );

  const panelCount = project.panels?.length ?? 0;
  const imageCount = useMemo(
    () =>
      project.nodes.reduce(
        (count, n) => (resolveNodeImage(n, project.assets) ? count + 1 : count),
        0
      ),
    [project.nodes, project.assets]
  );

  const fileSlug =
    project.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'video-concept';

  const syncProjectToHermes = useCallback(async () => {
    setSyncingHermes(true);
    setHermesSyncError(null);
    try {
      const res = await fetch('/api/hermes/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project }),
      });
      if (!res.ok) {
        throw new Error('Could not sync concept to Hermes MCP endpoint.');
      }
      const data = (await res.json()) as { nodeCount: number; panelCount: number };
      setHermesSyncState(
        `Synced to /mcp · ${data.panelCount > 0 ? `${data.panelCount} panels · ` : ''}${data.nodeCount} nodes`
      );
    } catch (err) {
      setHermesSyncError(
        err instanceof Error ? err.message : 'Failed to sync concept to Hermes.'
      );
    } finally {
      setSyncingHermes(false);
    }
  }, [project]);

  // Automatically keep the live MCP endpoint updated when Export is opened
  useEffect(() => {
    void syncProjectToHermes();
  }, [syncProjectToHermes]);

  const announceExport = (label: string) => {
    setExportStatus(`Downloaded ${label}`);
    setTimeout(() => setExportStatus(null), 2800);
  };

  const handleDownloadAiMarkdown = () => {
    triggerDownload(
      `${fileSlug}-ai-concept-handoff.md`,
      aiMarkdown,
      'text/markdown;charset=utf-8'
    );
    announceExport(`${fileSlug}-ai-concept-handoff.md`);
  };

  const handleDownloadAiJson = () => {
    triggerDownload(
      `${fileSlug}-ai-concept-spec.json`,
      aiJson,
      'application/json;charset=utf-8'
    );
    announceExport(`${fileSlug}-ai-concept-spec.json`);
  };

  const handleCopyAiInput = () => {
    const content = aiPreviewFormat === 'json' ? aiJson : aiMarkdown;
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedFullAi(true);
    setTimeout(() => setCopiedFullAi(false), 1800);
  };

  const activeHermesSnippet =
    hermesTab === 'config'
      ? hermesConfigYaml
      : hermesTab === 'skill'
        ? hermesSkillMd
        : hermesCliScript;

  const handleCopyHermesSnippet = () => {
    navigator.clipboard?.writeText(activeHermesSnippet).catch(() => {});
    setCopiedHermes(true);
    setTimeout(() => setCopiedHermes(false), 1800);
  };

  const handleDownloadHermesSkill = () => {
    triggerDownload('SKILL.md', hermesSkillMd, 'text/markdown;charset=utf-8');
    announceExport('SKILL.md (Hermes Skill)');
  };

  const handleDownloadHermesConfig = () => {
    triggerDownload('config.yaml', hermesConfigYaml, 'text/yaml;charset=utf-8');
    announceExport('config.yaml (Hermes MCP)');
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0B0D11] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1040px] space-y-6 sm:space-y-8 pb-8">
        {/* Header & Primary AI Export Actions */}
        <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/[0.08] pb-5 sm:pb-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              Export Concept for AI
            </h1>
            <p className="max-w-2xl text-xs text-slate-400 leading-relaxed">
              Download "{project.title}" as an AI-ready file or connect this studio directly into Hermes Agent via MCP and SKILL.md.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="export-ai-md-btn"
              onClick={handleDownloadAiMarkdown}
              className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-lg bg-[#6366F1] px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#5558E6] transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download AI File (.md)
            </button>
            <button
              type="button"
              data-testid="export-ai-json-btn"
              onClick={handleDownloadAiJson}
              className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#12151C] px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-200 hover:border-white/[0.24] transition-colors whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
              AI Spec (.json)
            </button>
            <button
              type="button"
              data-testid="copy-ai-handoff-btn"
              onClick={handleCopyAiInput}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#12151C] px-3 py-2.5 sm:py-2 text-xs font-medium text-slate-200 hover:border-white/[0.24] transition-colors whitespace-nowrap"
            >
              {copiedFullAi ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy for AI
                </>
              )}
            </button>
          </div>
        </div>

        {exportStatus && (
          <div
            data-testid="export-status-banner"
            className="no-print flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-300"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{exportStatus}</span>
          </div>
        )}

        {/* Hermes Agent Installation & MCP Section */}
        <section
          data-testid="hermes-install-section"
          className="no-print rounded-xl border border-white/[0.08] bg-[#12151C] overflow-hidden"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/[0.08] bg-[#151923] px-4 py-3.5 sm:px-5">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 shrink-0 text-[#818CF8]" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Install in Hermes Agent
                </h2>
              </div>
              <p className="text-xs text-slate-400 break-words">
                Connect Hermes Agent directly to <span className="text-slate-200">{appOrigin}/mcp</span> or install the portable <span className="text-slate-200">SKILL.md</span> package.
              </p>
            </div>

            <div className="flex flex-wrap lg:flex-nowrap shrink-0 items-center gap-2">
              <button
                type="button"
                data-testid="hermes-sync-btn"
                onClick={() => void syncProjectToHermes()}
                disabled={syncingHermes}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0B0D11] px-3 py-2 sm:py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-400/40 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#818CF8] ${syncingHermes ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Sync Concept
              </button>
              <button
                type="button"
                data-testid="hermes-download-skill-btn"
                onClick={handleDownloadHermesSkill}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-3 py-2 sm:py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 hover:text-white transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download SKILL.md
              </button>
              <button
                type="button"
                data-testid="hermes-download-config-btn"
                onClick={handleDownloadHermesConfig}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0B0D11] px-3 py-2 sm:py-1.5 text-xs font-medium text-slate-200 hover:border-white/[0.24] transition-colors whitespace-nowrap"
              >
                <FileCode2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                config.yaml
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto items-center gap-1 rounded-md border border-white/[0.08] bg-[#0B0D11] p-0.5">
                <button
                  type="button"
                  data-testid="hermes-tab-config"
                  onClick={() => setHermesTab('config')}
                  className={`rounded px-2.5 py-1.5 sm:py-1 text-center text-[11px] font-medium transition-colors whitespace-nowrap ${
                    hermesTab === 'config'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  MCP Config
                </button>
                <button
                  type="button"
                  data-testid="hermes-tab-skill"
                  onClick={() => setHermesTab('skill')}
                  className={`rounded px-2.5 py-1.5 sm:py-1 text-center text-[11px] font-medium transition-colors whitespace-nowrap ${
                    hermesTab === 'skill'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  SKILL.md
                </button>
                <button
                  type="button"
                  data-testid="hermes-tab-cli"
                  onClick={() => setHermesTab('cli')}
                  className={`rounded px-2.5 py-1.5 sm:py-1 text-center text-[11px] font-medium transition-colors whitespace-nowrap ${
                    hermesTab === 'cli'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Quick CLI
                </button>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                {hermesSyncState && !hermesSyncError && (
                  <span
                    data-testid="hermes-sync-status"
                    className="text-[11px] font-medium text-emerald-400 tabular-nums"
                  >
                    {hermesSyncState}
                  </span>
                )}
                {hermesSyncError && (
                  <span className="text-[11px] font-medium text-red-400">
                    {hermesSyncError}
                  </span>
                )}
                <button
                  type="button"
                  data-testid="hermes-copy-snippet-btn"
                  onClick={handleCopyHermesSnippet}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#0B0D11] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-white/[0.22] transition-colors whitespace-nowrap"
                >
                  {copiedHermes ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre
              data-testid="hermes-snippet-preview"
              className="max-h-[260px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/[0.06] bg-[#0B0D11] p-3.5 text-[12px] leading-relaxed text-slate-200"
            >
              {activeHermesSnippet}
            </pre>

            <p className="text-[11px] leading-relaxed text-slate-400">
              MCP tools exposed to Hermes Agent: <span className="text-slate-300">get_synced_concept</span> · <span className="text-slate-300">compile_concept_handoff</span> · <span className="text-slate-300">generate_universal_prompts</span> · <span className="text-slate-300">create_video_concept_plan</span> · <span className="text-slate-300">list_workflow_templates</span>.
            </p>
          </div>
        </section>

        {/* AI Input File Live Preview */}
        <section
          data-testid="ai-handoff-preview-section"
          className="rounded-xl border border-white/[0.08] bg-[#12151C] overflow-hidden"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.08] bg-[#151923] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0B0D11] p-0.5">
                <button
                  type="button"
                  data-testid="preview-format-md"
                  onClick={() => setAiPreviewFormat('md')}
                  className={`rounded px-2.5 py-1.5 sm:py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    aiPreviewFormat === 'md'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Markdown (.md)
                </button>
                <button
                  type="button"
                  data-testid="preview-format-json"
                  onClick={() => setAiPreviewFormat('json')}
                  className={`rounded px-2.5 py-1.5 sm:py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    aiPreviewFormat === 'json'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Structured Spec (.json)
                </button>
              </div>

              <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                {panelCount > 0 ? `${panelCount} panels · ` : ''}
                {project.nodes.length} nodes
                {imageCount > 0 ? ` · ${imageCount} ref ${imageCount === 1 ? 'image' : 'images'}` : ''}
              </span>
            </div>

            {aiPreviewFormat === 'json' && imageCount > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-slate-300">
                <input
                  type="checkbox"
                  checked={includeInlineImagesInJson}
                  onChange={(e) => setIncludeInlineImagesInJson(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-white/20 bg-[#0B0D11] accent-[#6366F1]"
                />
                Embed images
              </label>
            )}
          </div>

          <div className="p-3.5 sm:p-5">
            <pre
              data-testid="ai-handoff-preview-code"
              className="max-h-[58dvh] sm:max-h-[68vh] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/[0.06] bg-[#0B0D11] p-3.5 sm:p-4 text-[12px] sm:text-[13px] leading-relaxed text-slate-200"
            >
              {aiPreviewFormat === 'json' ? aiJson : aiMarkdown}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
