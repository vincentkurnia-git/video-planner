import { useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Search, X } from 'lucide-react';
import type { NodeCategory, WorkspaceView } from '../../types/studio';
import { NODE_DEFINITIONS } from '../../engine/nodeRegistry';
import { CONNECTOR_LEGEND_ROLES, EDGE_ROLE_SPECS } from '../../engine/edgeStyles';
import { getCategoryIcon } from '../canvas/StudioNodeCard';
import { ConnectorLegendSwatch } from '../canvas/StudioWorkflowEdge';
import {
  CONNECTOR_ROLE_DESCRIPTIONS,
  GUIDANCE_SECTIONS,
  GUIDE_SHORTCUTS,
  filterGuidanceSections,
  type GuideLanguage,
  type LocalizedText,
} from '../../data/guidanceContent';

interface GuidanceViewProps {
  onNavigate: (view: WorkspaceView) => void;
}

const CORE_NODE_LIST: NodeCategory[] = [
  'idea',
  'character',
  'environment',
  'visual_style',
  'scene',
  'shot',
  'note',
];

const EXTRA_NODE_LIST: NodeCategory[] = [
  'story',
  'motion',
  'image_prompt',
  'video_prompt',
  'audio',
  'transition',
  'blueprint',
];

const NODE_ROLE_DESCRIPTIONS: Record<NodeCategory, LocalizedText> = {
  idea: {
    id: 'Konsep inti, tujuan video, target audiens, genre, dan nuansa utama.',
    en: 'Core video concept, objective, audience, genre, and creative direction.',
  },
  story: {
    id: 'Ringkasan alur cerita dari pembukaan, konflik, klimaks, hingga penutup.',
    en: 'Narrative arc outlining beginning, turning point, climax, and ending.',
  },
  character: {
    id: 'Profil visual karakter (wajah, pakaian, aksesori) agar konsisten di tiap adegan.',
    en: 'Reusable character appearance, wardrobe, and consistency notes across scenes.',
  },
  environment: {
    id: 'Lokasi, arsitektur, cuaca, waktu, dan pencahayaan latar adegan.',
    en: 'Reusable location, architecture, weather, time of day, and lighting.',
  },
  visual_style: {
    id: 'Gaya visual, color grading, tekstur film, dan karakter lensa seluruh video.',
    en: 'Look preset, color grading, film texture, and lens feel applied across scenes.',
  },
  scene: {
    id: 'Babak atau adegan tertentu yang menggabungkan karakter, lokasi, dan tujuan emosi.',
    en: 'Individual story beat combining characters, environment, and emotional intent.',
  },
  shot: {
    id: 'Rincian kamera per klip: jarak shot, sudut kamera, gerakan, dan durasi detik.',
    en: 'Per-clip camera framing, angle, movement, lighting, and duration in seconds.',
  },
  motion: {
    id: 'Arah gerakan subjek, kamera, kecepatan, dan ritme aksi dalam klip.',
    en: 'Subject movement, camera motion, pacing speed, and physical intensity.',
  },
  image_prompt: {
    id: 'Prompt gambar untuk karakter, lingkungan, atau frame kunci (keyframe).',
    en: 'General image prompt for character sheets, environments, or storyboard keyframes.',
  },
  video_prompt: {
    id: 'Prompt video untuk menganimasikan adegan/shot menjadi klip bergerak.',
    en: 'General video generation prompt describing visual action and camera motion.',
  },
  audio: {
    id: 'Narasi/dialog, musik latar, efek suara (SFX), dan atmosfer ambien.',
    en: 'Voiceover or dialogue, background score, sound effects, and ambient audio.',
  },
  transition: {
    id: 'Jenis perpindahan antar adegan (cut, cross dissolve, match cut, whip pan).',
    en: 'Editorial transition type and pacing between clips or scenes.',
  },
  blueprint: {
    id: 'Ringkasan akhir proyek dan catatan produksi sebelum diekspor.',
    en: 'Final production checklist and summary before exporting.',
  },
  note: {
    id: 'Catatan bebas atau pengingat kreatif yang bisa ditempel ke node mana pun.',
    en: 'Freeform reminder or creative note tethered to any card on the canvas.',
  },
};

export function GuidanceView({ onNavigate }: GuidanceViewProps) {
  const [lang, setLang] = useState<GuideLanguage>('id');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string>(GUIDANCE_SECTIONS[0].id);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const visibleSections = useMemo(
    () => filterGuidanceSections(GUIDANCE_SECTIONS, searchQuery, lang),
    [searchQuery, lang]
  );

  const handleJumpToSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    const el = document.getElementById(`guide-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      ref={scrollContainerRef}
      data-testid="guidance-view"
      className="h-full w-full overflow-y-auto bg-[#0B0D11] text-[#E6EAF2]"
    >
      <div className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Clean Editorial Page Header */}
        <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#818CF8]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'id' ? 'Panduan Penggunaan' : 'Workspace Manual'}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              {lang === 'id'
                ? 'Panduan Lengkap Setiap Fitur'
                : 'Complete Feature Guide'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {lang === 'id'
                ? 'Pelajari cara kerja Canvas, Panel Storyboard, jenis garis koneksi, unggah gambar node, hingga Generate Prompt & Export paket AI.'
                : 'Understand how the Canvas, Sequential Panels, functional connectors, node images, universal AI prompts, and AI handoff exports work together.'}
            </p>
          </div>

          {/* Bilingual Language Segmented Toggle (ID / EN) */}
          <div
            role="group"
            aria-label={lang === 'id' ? 'Pilih bahasa panduan' : 'Select guide language'}
            className="inline-flex shrink-0 self-start rounded-lg border border-white/[0.09] bg-[#12151C] p-0.5 sm:self-end"
          >
            <button
              type="button"
              data-testid="guide-lang-id"
              onClick={() => setLang('id')}
              aria-pressed={lang === 'id'}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                lang === 'id'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Bahasa Indonesia
            </button>
            <button
              type="button"
              data-testid="guide-lang-en"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-[#6366F1] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Search Bar + Mobile/Tablet Section Jump Strip */}
        <div className="mt-5 flex flex-col gap-3">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="guide-search-input"
              aria-label={lang === 'id' ? 'Cari panduan fitur' : 'Search feature guide'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Cari fitur (misal: panel, panah, gambar, prompt, export)...'
                  : 'Search features (e.g. panel, arrow, image, prompt, export)...'
              }
              className="w-full rounded-lg border border-white/[0.09] bg-[#12151C] py-2.5 pl-9 pr-9 text-xs text-slate-100 placeholder-slate-500 focus:border-[#818CF8]/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={lang === 'id' ? 'Hapus pencarian' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Compact horizontal TOC strip for Mobile & Tablet */}
          {visibleSections.length > 0 && (
            <nav
              aria-label={lang === 'id' ? 'Navigasi topik panduan' : 'Guide topic navigation'}
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
            >
              {visibleSections.map((section) => {
                const active = activeSectionId === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleJumpToSection(section.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#818CF8]/50 bg-[#6366F1]/15 text-white'
                        : 'border-white/[0.08] bg-[#12151C] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-[11px] text-[#818CF8] tabular-nums">
                      {section.number}
                    </span>
                    <span>{section.shortTitle[lang]}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Main 2-Column Documentation Body */}
        <div className="mt-7 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
          {/* Desktop Sticky Table of Contents Rail */}
          <aside className="hidden lg:block">
            <nav
              aria-label={lang === 'id' ? 'Daftar isi panduan' : 'Guide contents'}
              className="sticky top-6 space-y-1"
            >
              <p className="px-2.5 pb-2 text-xs font-medium text-slate-500">
                {lang === 'id' ? 'Daftar Isi' : 'Contents'}
              </p>
              {visibleSections.map((section) => {
                const active = activeSectionId === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleJumpToSection(section.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-white/[0.07] font-medium text-white'
                        : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-[#818CF8] tabular-nums">
                      {section.number}
                    </span>
                    <span className="truncate">{section.shortTitle[lang]}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Guide Sections Content */}
          <div className="min-w-0 space-y-10 pb-16">
            {visibleSections.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#12151C] px-6 py-10 text-center">
                <p className="text-sm font-medium text-slate-200">
                  {lang === 'id'
                    ? `Tidak ada topik panduan yang cocok dengan "${searchQuery}".`
                    : `No guide topics match "${searchQuery}".`}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {lang === 'id'
                    ? 'Coba kata kunci lain seperti panel, node, gambar, garis, prompt, atau export.'
                    : 'Try another keyword such as panel, node, image, connector, prompt, or export.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-4 inline-flex items-center rounded-lg border border-white/[0.12] bg-[#181C26] px-4 py-2 text-xs font-medium text-slate-200 hover:border-white/[0.22] hover:text-white transition-colors"
                >
                  {lang === 'id' ? 'Reset pencarian' : 'Clear search'}
                </button>
              </div>
            ) : (
              visibleSections.map((section, idx) => (
                <section
                  key={section.id}
                  id={`guide-section-${section.id}`}
                  className={idx === 0 ? '' : 'border-t border-white/[0.07] pt-9'}
                >
                  {/* Section Title Row */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
                        <span className="mr-2 text-[#818CF8] tabular-nums">
                          {section.number}.
                        </span>
                        {section.title[lang]}
                      </h2>
                      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
                        {section.summary[lang]}
                      </p>
                    </div>

                    {section.targetView && section.actionLabel && (
                      <button
                        type="button"
                        data-testid={`guide-jump-${section.id}`}
                        onClick={() => onNavigate(section.targetView!)}
                        className="inline-flex shrink-0 self-start items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141821] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-white transition-colors whitespace-nowrap"
                      >
                        <span>{section.actionLabel[lang]}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Explanation Cards */}
                  <div
                    className={`mt-5 grid gap-3.5 ${
                      section.items.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {section.items.map((item) => (
                      <article
                        key={item.id}
                        className="flex flex-col rounded-xl border border-white/[0.08] bg-[#12151C] p-4 sm:p-5"
                      >
                        <h3 className="font-display text-sm font-semibold text-slate-100">
                          {item.title[lang]}
                        </h3>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300">
                          {item.description[lang]}
                        </p>
                        {item.tip && (
                          <p className="mt-3 border-t border-white/[0.06] pt-2.5 text-xs leading-relaxed text-slate-400">
                            <span className="font-medium text-[#818CF8]">
                              {lang === 'id' ? 'Tips: ' : 'Tip: '}
                            </span>
                            {item.tip[lang]}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>

                  {/* Live Node Category Reference (Section 02) */}
                  {section.showNodeReference && (
                    <div className="mt-5 space-y-5">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-300">
                          {lang === 'id'
                            ? 'Node Konsep Utama (Add Node)'
                            : 'Core Concept Nodes (Add Node)'}
                        </h3>
                        <div className="mt-2.5 grid gap-x-6 gap-y-0 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#12151C] px-4 sm:grid-cols-2 sm:divide-y-0">
                          {CORE_NODE_LIST.map((cat) => {
                            const def = NODE_DEFINITIONS[cat];
                            const Icon = getCategoryIcon(cat);
                            return (
                              <div
                                key={cat}
                                className="flex items-start gap-3 py-3 sm:border-b sm:border-white/[0.06] sm:last:border-b-0"
                              >
                                <Icon
                                  className="mt-0.5 h-4 w-4 shrink-0"
                                  style={{ color: def.accentHex }}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-100">
                                    {def.shortTitle}
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                                    {NODE_ROLE_DESCRIPTIONS[cat][lang]}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold text-slate-300">
                          {lang === 'id'
                            ? 'Tahap Produksi Lanjutan (More production stages)'
                            : 'Additional Production Stages (More production stages)'}
                        </h3>
                        <div className="mt-2.5 grid gap-x-6 gap-y-0 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#12151C] px-4 sm:grid-cols-2 sm:divide-y-0">
                          {EXTRA_NODE_LIST.map((cat) => {
                            const def = NODE_DEFINITIONS[cat];
                            const Icon = getCategoryIcon(cat);
                            return (
                              <div
                                key={cat}
                                className="flex items-start gap-3 py-3 sm:border-b sm:border-white/[0.06] sm:last:border-b-0"
                              >
                                <Icon
                                  className="mt-0.5 h-4 w-4 shrink-0"
                                  style={{ color: def.accentHex }}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-100">
                                    {def.shortTitle}
                                  </p>
                                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                                    {NODE_ROLE_DESCRIPTIONS[cat][lang]}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Live Functional Connector Swatches Reference (Section 04) */}
                  {section.showConnectorReference && (
                    <div
                      data-testid="guide-connector-matrix"
                      className="mt-5 grid gap-3 sm:grid-cols-2"
                    >
                      {CONNECTOR_LEGEND_ROLES.map((role) => {
                        const spec = EDGE_ROLE_SPECS[role];
                        return (
                          <div
                            key={role}
                            className="flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-[#12151C] p-4"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-7 items-center rounded-md bg-[#0B0D11] px-2.5 border border-white/[0.06]">
                                <ConnectorLegendSwatch spec={spec} />
                              </div>
                              <span className="font-display text-sm font-semibold text-slate-100">
                                {spec.label}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed text-slate-400">
                              {CONNECTOR_ROLE_DESCRIPTIONS[role][lang]}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Clean Keyboard & Canvas Shortcuts Table (Section 09) */}
                  {section.showShortcuts && (
                    <div className="mt-5 overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C]">
                      <div className="divide-y divide-white/[0.06]">
                        {GUIDE_SHORTCUTS.map((shortcut) => (
                          <div
                            key={shortcut.keys}
                            className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-6"
                          >
                            <span className="w-40 shrink-0 text-xs font-semibold text-slate-100 tabular-nums">
                              {shortcut.keys}
                            </span>
                            <span className="text-xs leading-relaxed text-slate-400">
                              {shortcut.action[lang]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
