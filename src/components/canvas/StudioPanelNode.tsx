import { memo, useState } from 'react';
import { NodeResizer, type NodeProps } from '@xyflow/react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from 'lucide-react';
import type { CanvasPanel, NodeCategory } from '../../types/studio';
import { NODE_DEFINITIONS } from '../../engine/nodeRegistry';
import { formatPanelNumber } from '../../engine/panelEngine';
import { getCategoryIcon } from './StudioNodeCard';

export interface StudioFlowPanelData extends Record<string, unknown> {
  panel: CanvasPanel;
  totalPanels: number;
  memberCount: number;
  isDropTarget: boolean;
  onRenamePanel: (panelId: string, title: string) => void;
  onUpdateSummary: (panelId: string, summary: string) => void;
  onResizePanel: (panelId: string, width: number, height: number) => void;
  onMovePanelOrder: (panelId: string, direction: -1 | 1) => void;
  onDeletePanel: (panelId: string) => void;
  onAddNodeInPanel: (panelId: string, category: NodeCategory) => void;
}

const PANEL_QUICK_NODE_CATEGORIES: NodeCategory[] = [
  'idea',
  'character',
  'environment',
  'visual_style',
  'scene',
  'shot',
  'audio',
  'note',
];

export const StudioPanelNode = memo(function StudioPanelNode({
  data,
  selected,
}: NodeProps) {
  const {
    panel,
    totalPanels,
    memberCount,
    isDropTarget,
    onRenamePanel,
    onUpdateSummary,
    onResizePanel,
    onMovePanelOrder,
    onDeletePanel,
    onAddNodeInPanel,
  } = data as unknown as StudioFlowPanelData;

  const [addOpen, setAddOpen] = useState(false);
  const seqLabel = formatPanelNumber(panel.order);
  const isFirst = panel.order <= 1;
  const isLast = panel.order >= totalPanels;

  return (
    <div
      data-testid={`canvas-panel-${panel.id}`}
      data-panel-order={panel.order}
      className={`group/panel relative h-full w-full rounded-2xl border transition-colors duration-150 ${
        isDropTarget
          ? 'border-[#818CF8] bg-[#6366F1]/[0.07] ring-2 ring-[#818CF8]/30'
          : selected
            ? 'border-[#818CF8]/70 bg-[#12151C]/65'
            : 'border-white/[0.1] bg-[#12151C]/45 hover:border-white/[0.16]'
      }`}
    >
      <NodeResizer
        minWidth={340}
        minHeight={260}
        isVisible={Boolean(selected)}
        lineStyle={{ borderColor: 'rgba(129, 140, 248, 0.55)', borderWidth: 1 }}
        handleStyle={{
          width: 8,
          height: 8,
          borderRadius: 2,
          backgroundColor: '#818CF8',
          borderColor: '#0B0D11',
        }}
        onResizeEnd={(_, params) => {
          onResizePanel(panel.id, Math.round(params.width), Math.round(params.height));
        }}
      />

      {/* Editorial Panel Header Bar */}
      <div className="flex h-[50px] items-center justify-between gap-3 border-b border-white/[0.07] px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            data-testid={`panel-order-label-${panel.id}`}
            className="shrink-0 text-xs font-semibold tracking-wide text-[#818CF8] tabular-nums"
          >
            {seqLabel}
          </span>
          <span className="h-3.5 w-px shrink-0 bg-white/[0.1]" aria-hidden="true" />
          <input
            type="text"
            aria-label={`Panel ${seqLabel} title`}
            value={panel.title}
            onChange={(e) => onRenamePanel(panel.id, e.target.value)}
            onClick={(e) => e.stopPropagation()}
            placeholder={`Panel ${seqLabel}`}
            className="nodrag nopan min-w-0 flex-1 truncate rounded bg-transparent px-1 py-0.5 font-display text-[13px] font-semibold text-slate-100 placeholder-slate-500 focus:bg-white/[0.06] focus:outline-none"
          />
          <span className="shrink-0 text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
            {memberCount} {memberCount === 1 ? 'node' : 'nodes'}
          </span>
        </div>

        {/* Clean Sequential Controls */}
        <div className="nodrag nopan relative flex shrink-0 items-center gap-0.5">
          {totalPanels > 1 && (
            <>
              <button
                type="button"
                disabled={isFirst}
                onClick={(e) => {
                  e.stopPropagation();
                  onMovePanelOrder(panel.id, -1);
                }}
                aria-label={`Move ${panel.title} earlier`}
                title="Move panel earlier"
                className="rounded-md p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={(e) => {
                  e.stopPropagation();
                  onMovePanelOrder(panel.id, 1);
                }}
                aria-label={`Move ${panel.title} later`}
                title="Move panel later"
                className="rounded-md p-1 text-slate-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAddOpen((v) => !v);
            }}
            aria-expanded={addOpen}
            aria-label={`Add node into ${panel.title}`}
            title="Add node into this panel"
            className="rounded-md p-1 text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeletePanel(panel.id);
            }}
            aria-label={`Remove panel ${panel.title} (keeps nodes)`}
            title="Remove panel frame (keeps nodes)"
            className="rounded-md p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {addOpen && (
            <div
              role="menu"
              aria-label={`Add node into ${panel.title}`}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-9 z-30 w-[190px] rounded-xl border border-white/[0.12] bg-[#141821] p-1.5 shadow-2xl shadow-black/70"
            >
              <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                Add to Panel {seqLabel}
              </div>
              {PANEL_QUICK_NODE_CATEGORIES.map((cat) => {
                const def = NODE_DEFINITIONS[cat];
                const Icon = getCategoryIcon(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onAddNodeInPanel(panel.id, cat);
                      setAddOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-200 hover:bg-white/[0.08] hover:text-white transition-colors"
                  >
                    <Icon
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: def.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{def.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Optional Beat / Panel Note (bottom-left footer inside panel) */}
      <div className="nodrag nopan pointer-events-auto absolute inset-x-4 bottom-2.5 flex items-center justify-between gap-2">
        <input
          type="text"
          aria-label={`Panel ${seqLabel} note`}
          value={panel.summary ?? ''}
          onChange={(e) => onUpdateSummary(panel.id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          placeholder="Optional beat note (e.g. 0:00–0:06 · Opening hook)..."
          className="w-full rounded bg-transparent px-1 py-0.5 text-[11px] text-slate-400 placeholder-slate-600 focus:bg-white/[0.05] focus:text-slate-200 focus:outline-none"
        />
      </div>

      {/* Empty Panel Hint */}
      {memberCount === 0 && (
        <div className="pointer-events-none flex h-[calc(100%-82px)] items-center justify-center px-6 text-center">
          <p className="text-xs text-slate-500">
            Drag nodes here or click <span className="text-slate-300 font-medium">+</span> above to build Panel {seqLabel}
          </p>
        </div>
      )}
    </div>
  );
});
