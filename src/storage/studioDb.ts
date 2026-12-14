import type { StudioSettings, VideoProject, WorkflowTemplate } from '../types/studio';
import { createSampleTravelerProject } from '../data/templates';

const DB_NAME = 'ai_video_workflow_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_TEMPLATES = 'custom_templates';
const STORE_META = 'meta';

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  defaultMode: 'guided',
  autoSave: true,
  snapToGrid: true,
  showMiniMap: false,
  showEdgeLabels: false,
  defaultVideoPlatform: 'Generic',
  defaultImagePlatform: 'Generic',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_TEMPLATES)) {
        db.createObjectStore(STORE_TEMPLATES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = operation(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB operation failed on ${storeName}.`));
    tx.oncomplete = () => db.close();
  });
}

export async function loadAllProjects(): Promise<VideoProject[]> {
  try {
    const projects = await withStore<VideoProject[]>(STORE_PROJECTS, 'readonly', (s) => s.getAll());
    if (projects.length === 0) {
      const sample = createSampleTravelerProject();
      await saveProject(sample);
      return [sample];
    }
    return projects.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch (err) {
    console.warn('IndexedDB unavailable, using in-memory sample project:', err);
    return [createSampleTravelerProject()];
  }
}

export async function saveProject(project: VideoProject): Promise<void> {
  const stamped: VideoProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  await withStore(STORE_PROJECTS, 'readwrite', (s) => s.put(stamped));
}

export async function deleteProjectById(projectId: string): Promise<void> {
  await withStore(STORE_PROJECTS, 'readwrite', (s) => s.delete(projectId));
}

export async function loadCustomTemplates(): Promise<WorkflowTemplate[]> {
  try {
    return await withStore<WorkflowTemplate[]>(STORE_TEMPLATES, 'readonly', (s) => s.getAll());
  } catch {
    return [];
  }
}

export async function saveCustomTemplate(template: WorkflowTemplate): Promise<void> {
  await withStore(STORE_TEMPLATES, 'readwrite', (s) => s.put(template));
}

export async function deleteCustomTemplate(templateId: string): Promise<void> {
  await withStore(STORE_TEMPLATES, 'readwrite', (s) => s.delete(templateId));
}

export async function loadStudioSettings(): Promise<StudioSettings> {
  try {
    const record = await withStore<{ key: string; value: StudioSettings } | undefined>(
      STORE_META,
      'readonly',
      (s) => s.get('settings')
    );
    return record?.value ? { ...DEFAULT_STUDIO_SETTINGS, ...record.value } : DEFAULT_STUDIO_SETTINGS;
  } catch {
    return DEFAULT_STUDIO_SETTINGS;
  }
}

export async function saveStudioSettings(settings: StudioSettings): Promise<void> {
  await withStore(STORE_META, 'readwrite', (s) => s.put({ key: 'settings', value: settings }));
}

export async function loadLastActiveProjectId(): Promise<string | null> {
  try {
    const record = await withStore<{ key: string; value: string } | undefined>(
      STORE_META,
      'readonly',
      (s) => s.get('activeProjectId')
    );
    return record?.value ?? null;
  } catch {
    return null;
  }
}

export async function saveLastActiveProjectId(projectId: string): Promise<void> {
  try {
    await withStore(STORE_META, 'readwrite', (s) =>
      s.put({ key: 'activeProjectId', value: projectId })
    );
  } catch {
    // Non-fatal
  }
}
