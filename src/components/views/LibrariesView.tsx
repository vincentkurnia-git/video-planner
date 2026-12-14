import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  Link2,
  MapPin,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import type {
  AssetCategory,
  CharacterNodeData,
  EnvironmentNodeData,
  ProjectAsset,
  SceneNodeData,
  VideoProject,
  WorkflowNode,
} from '../../types/studio';
import {
  buildCharacterMasterDescription,
  buildCharacterTurnaroundViews,
  buildEnvironmentMasterDescription,
} from '../../engine/workflowEngine';

interface LibrariesViewProps {
  section: 'assets' | 'characters' | 'environments';
  project: VideoProject;
  onAddAsset: (asset: ProjectAsset) => void;
  onUpdateAsset: (assetId: string, partial: Partial<ProjectAsset>) => void;
  onDeleteAsset: (assetId: string) => void;
  onAddNodeOfType: (category: 'character' | 'environment') => void;
  onInspectNode: (nodeId: string) => void;
}

const ASSET_CATEGORIES: AssetCategory[] = [
  'Character Reference',
  'Environment Reference',
  'Moodboard',
  'Style Reference',
  'Product Image',
  'Storyboard Frame',
  'Other Reference',
];

export function LibrariesView({
  section,
  project,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onAddNodeOfType,
  onInspectNode,
}: LibrariesViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadCategory, setUploadCategory] = useState<AssetCategory>('Character Reference');
  const [assetFilter, setAssetFilter] = useState<'All' | AssetCategory>('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const characters = useMemo(
    () => project.nodes.filter((n) => n.category === 'character') as WorkflowNode<CharacterNodeData>[],
    [project.nodes]
  );

  const environments = useMemo(
    () =>
      project.nodes.filter((n) => n.category === 'environment') as WorkflowNode<EnvironmentNodeData>[],
    [project.nodes]
  );

  const scenes = useMemo(
    () => project.nodes.filter((n) => n.category === 'scene') as WorkflowNode<SceneNodeData>[],
    [project.nodes]
  );

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const asset: ProjectAsset = {
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name.replace(/\.[^/.]+$/, ''),
          category: uploadCategory,
          dataUrl: reader.result,
          notes: '',
          attachedNodeIds: [],
          createdAt: new Date().toISOString(),
        };
        onAddAsset(asset);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return (
    <div className="h-full overflow-y-auto bg-[#0B0D11] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1160px] space-y-6 sm:space-y-8">
        {/* CHARACTER LIBRARY */}
        {section === 'characters' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100">
                  Character Library
                </h1>
                <p className="max-w-2xl text-sm text-slate-400">
                  Manage reusable character master profiles. Every connected scene and prompt pulls from these single-source descriptions to keep identity consistent.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddNodeOfType('character')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5558E6] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Character Profile
              </button>
            </div>

            {characters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#12151C]/60 p-12 text-center space-y-3">
                <p className="font-display text-sm font-semibold text-slate-200">
                  No characters created yet
                </p>
                <p className="text-xs text-slate-400">
                  Create a reusable character card to maintain consistent face, hair, and outfit details across scenes.
                </p>
                <button
                  type="button"
                  onClick={() => onAddNodeOfType('character')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Create Character
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {characters.map((char) => {
                  const master = buildCharacterMasterDescription(char.data);
                  const views = buildCharacterTurnaroundViews(char.data);
                  const linkedScenes = scenes.filter(
                    (sc) =>
                      (sc.data.linkedCharacterNodeIds || []).includes(char.id) ||
                      project.edges.some((e) => e.source === char.id && e.target === sc.id)
                  );
                  const attachedAssets = project.assets.filter((a) =>
                    a.attachedNodeIds.includes(char.id)
                  );

                  return (
                    <div
                      key={char.id}
                      className="rounded-xl border border-white/[0.08] bg-[#12151C] p-6 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/15 text-pink-400">
                            <User className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <h2 className="font-display text-lg font-semibold text-slate-100">
                              {char.data.characterName || char.label}
                            </h2>
                            <div className="text-xs text-slate-400">
                              {[char.data.characterRole, char.data.age, char.data.genderPresentation]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectNode(char.id)}
                          className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#818CF8] hover:text-white whitespace-nowrap"
                        >
                          Edit Profile
                        </button>
                      </div>

                      <div className="space-y-2 rounded-lg bg-[#0B0D11] p-3.5 border border-white/[0.06]">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-pink-300">
                            Master Consistency Prompt
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`char-${char.id}`, master)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                          >
                            {copiedKey === `char-${char.id}` ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedKey === `char-${char.id}` ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-300">{master}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[11px] text-slate-500">Consistency Rule</span>
                          <p className="mt-0.5 text-slate-300">
                            {char.data.consistencyNotes || 'No special rules set.'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500">Reused In</span>
                          <p className="mt-0.5 text-slate-300">
                            {linkedScenes.length > 0
                              ? linkedScenes.map((s) => `Scene ${s.data.sceneNumber}`).join(', ')
                              : 'Not linked to scenes yet'}
                          </p>
                        </div>
                      </div>

                      {/* Turnaround & Variation Copy Actions */}
                      <div className="space-y-1.5 border-t border-white/[0.06] pt-3">
                        <span className="text-[11px] text-slate-400">
                          Reference Sheet Prompt Generators
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              ['front', 'Front View'],
                              ['side', 'Side View'],
                              ['back', 'Back View'],
                              ['expressions', 'Expressions'],
                              ['outfits', 'Outfits'],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleCopy(`${char.id}-${key}`, views[key])}
                              className="rounded-md border border-white/[0.09] bg-[#0B0D11] px-2.5 py-1 text-[11px] text-slate-300 hover:border-white/[0.2] hover:text-white transition-colors"
                            >
                              {copiedKey === `${char.id}-${key}` ? 'Copied!' : `Copy ${label}`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {attachedAssets.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pt-1">
                          {attachedAssets.map((asset) => (
                            <img
                              key={asset.id}
                              src={asset.dataUrl}
                              alt={asset.name}
                              referrerPolicy="no-referrer"
                              className="h-16 w-16 rounded-lg border border-white/[0.1] object-cover shrink-0"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ENVIRONMENT LIBRARY */}
        {section === 'environments' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100">
                  Environment Library
                </h1>
                <p className="max-w-2xl text-sm text-slate-400">
                  Reusable world profiles locking lighting, architecture, weather, and color palettes across multiple scenes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddNodeOfType('environment')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5558E6] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Environment
              </button>
            </div>

            {environments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#12151C]/60 p-12 text-center space-y-3">
                <p className="font-display text-sm font-semibold text-slate-200">
                  No environments defined yet
                </p>
                <button
                  type="button"
                  onClick={() => onAddNodeOfType('environment')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Create Environment
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {environments.map((env) => {
                  const master = buildEnvironmentMasterDescription(env.data);
                  const linkedScenes = scenes.filter(
                    (sc) =>
                      sc.data.linkedEnvironmentNodeId === env.id ||
                      project.edges.some((e) => e.source === env.id && e.target === sc.id)
                  );
                  return (
                    <div
                      key={env.id}
                      className="rounded-xl border border-white/[0.08] bg-[#12151C] p-6 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                            <MapPin className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <h2 className="font-display text-lg font-semibold text-slate-100">
                              {env.data.environmentName || env.label}
                            </h2>
                            <div className="text-xs text-slate-400">
                              {[env.data.settingType, env.data.timeOfDay, env.data.weather]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectNode(env.id)}
                          className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#818CF8] hover:text-white whitespace-nowrap"
                        >
                          Edit World
                        </button>
                      </div>

                      <div className="space-y-2 rounded-lg bg-[#0B0D11] p-3.5 border border-white/[0.06]">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-emerald-300">
                            Environment Master Description
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`env-${env.id}`, master)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                          >
                            {copiedKey === `env-${env.id}` ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedKey === `env-${env.id}` ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-300">{master}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[11px] text-slate-500">Lighting & Palette</span>
                          <p className="mt-0.5 text-slate-300">
                            {[env.data.lighting, env.data.colorPalette].filter(Boolean).join(' · ') || '—'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500">Reused In</span>
                          <p className="mt-0.5 text-slate-300">
                            {linkedScenes.length > 0
                              ? linkedScenes.map((s) => `Scene ${s.data.sceneNumber}`).join(', ')
                              : 'Not linked to scenes yet'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ASSET LIBRARY */}
        {section === 'assets' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100">
                  Visual Reference Asset Library
                </h1>
                <p className="max-w-2xl text-sm text-slate-400">
                  Upload reference photos, moodboards, character sheets, or product shots from your computer and attach them directly to workflow nodes and storyboard frames.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Category for uploaded asset"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as AssetCategory)}
                  className="rounded-lg border border-white/[0.1] bg-[#12151C] px-3 py-2 text-xs text-slate-200 focus:border-[#818CF8] focus:outline-none"
                >
                  {ASSET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5558E6] whitespace-nowrap"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Upload Reference Images
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#12151C] p-1 border border-white/[0.08] w-fit">
              {(['All', ...ASSET_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAssetFilter(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    assetFilter === cat
                      ? 'bg-[#6366F1] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {project.assets.filter((a) => assetFilter === 'All' || a.category === assetFilter)
              .length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#12151C]/60 p-12 text-center space-y-3">
                <p className="font-display text-sm font-semibold text-slate-200">
                  No visual reference assets uploaded yet
                </p>
                <p className="mx-auto max-w-md text-xs text-slate-400 leading-relaxed">
                  Uploaded images are stored locally inside your project database and serve as visual anchors for character consistency, lighting references, and storyboard cards.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-medium text-white"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> Upload First Reference
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {project.assets
                  .filter((a) => assetFilter === 'All' || a.category === assetFilter)
                  .map((asset) => (
                    <div
                      key={asset.id}
                      className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C] flex flex-col"
                    >
                      <div className="aspect-video w-full bg-[#0B0D11] overflow-hidden border-b border-white/[0.06]">
                        <img
                          src={asset.dataUrl}
                          alt={asset.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-slate-400">{asset.category}</span>
                            <button
                              type="button"
                              onClick={() => onDeleteAsset(asset.id)}
                              aria-label={`Delete asset ${asset.name}`}
                              className="text-slate-500 hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <input
                            aria-label="Asset name"
                            value={asset.name}
                            onChange={(e) => onUpdateAsset(asset.id, { name: e.target.value })}
                            className="w-full rounded border border-white/[0.08] bg-[#0B0D11] px-2 py-1 text-xs font-medium text-slate-100 focus:border-[#818CF8] focus:outline-none"
                          />
                          <input
                            aria-label="Asset notes"
                            value={asset.notes}
                            placeholder="Usage notes (e.g., use as --sref lighting anchor)..."
                            onChange={(e) => onUpdateAsset(asset.id, { notes: e.target.value })}
                            className="w-full rounded border border-white/[0.08] bg-[#0B0D11] px-2 py-1 text-[11px] text-slate-300 placeholder-slate-500 focus:border-[#818CF8] focus:outline-none"
                          />
                        </div>

                        {/* Attach to node */}
                        <div className="space-y-1.5 border-t border-white/[0.06] pt-2.5">
                          <label className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Link2 className="h-3 w-3" aria-hidden="true" />
                            Attach to workflow node
                          </label>
                          <select
                            aria-label={`Attach ${asset.name} to node`}
                            value=""
                            onChange={(e) => {
                              const nodeId = e.target.value;
                              if (!nodeId || asset.attachedNodeIds.includes(nodeId)) return;
                              onUpdateAsset(asset.id, {
                                attachedNodeIds: [...asset.attachedNodeIds, nodeId],
                              });
                            }}
                            className="w-full rounded border border-white/[0.08] bg-[#0B0D11] px-2 py-1 text-[11px] text-slate-200"
                          >
                            <option value="">Select node to attach...</option>
                            {project.nodes.map((n) => (
                              <option key={n.id} value={n.id}>
                                {n.label}
                              </option>
                            ))}
                          </select>
                          {asset.attachedNodeIds.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-indigo-300">
                              {asset.attachedNodeIds.map((nid) => {
                                const node = project.nodes.find((n) => n.id === nid);
                                if (!node) return null;
                                return (
                                  <button
                                    key={nid}
                                    type="button"
                                    onClick={() => onInspectNode(nid)}
                                    className="underline decoration-indigo-400/40 underline-offset-2 hover:text-white"
                                  >
                                    {node.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
