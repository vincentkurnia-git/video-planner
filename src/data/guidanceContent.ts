import type { WorkspaceView } from '../types/studio';
import type { EdgeFunctionalRole } from '../engine/edgeStyles';

export type GuideLanguage = 'id' | 'en';

export interface LocalizedText {
  id: string;
  en: string;
}

export interface GuideItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  tip?: LocalizedText;
}

export interface GuideSection {
  id: string;
  number: string;
  title: LocalizedText;
  shortTitle: LocalizedText;
  summary: LocalizedText;
  targetView?: WorkspaceView;
  actionLabel?: LocalizedText;
  keywords: string[];
  items: GuideItem[];
  showNodeReference?: boolean;
  showConnectorReference?: boolean;
  showShortcuts?: boolean;
}

export interface GuideShortcut {
  keys: string;
  action: LocalizedText;
}

export const CONNECTOR_ROLE_DESCRIPTIONS: Record<EdgeFunctionalRole, LocalizedText> = {
  sequence: {
    id: 'Garis solid dengan panah untuk urutan alur utama (misalnya Idea ke Story, Scene ke Shot, Shot ke Motion).',
    en: 'Solid line with an arrow for chronological pipeline progression (e.g. Idea to Story, Scene to Shot, Shot to Motion).',
  },
  reference: {
    id: 'Garis melengkung putus-putus berujung titik penuh untuk menghubungkan referensi Character, Environment, atau Keyframe Image ke Scene/Shot/Video.',
    en: 'Dashed curved line ending in a solid dot when linking Character, Environment, or Keyframe Image references into Scenes, Shots, or Video Prompts.',
  },
  style: {
    id: 'Garis titik-strip kuning berujung belah ketupat yang keluar dari Visual Style untuk menerapkan nuansa warna, lensa, dan estetika visual.',
    en: 'Amber dash-dot curve ending in a diamond from Visual Style to apply color grading, lens feel, and visual aesthetic.',
  },
  atmosphere: {
    id: 'Garis titik-titik merah muda berujung lingkaran berongga untuk koneksi Audio (musik, suara, dialog) dan Transition antar bagian.',
    en: 'Dotted rose curve ending in a hollow ring for Audio (music, SFX, dialogue) and Transition pacing links.',
  },
  output: {
    id: 'Garis titik halus berujung garis stop vertikal untuk menandai aset dan prompt yang dikompilasi ke Final Production Blueprint.',
    en: 'Fine-dotted line ending in a perpendicular stop bar indicating assets and prompts feeding into the Final Production Blueprint.',
  },
  note: {
    id: 'Garis lurus tipis putus-putus tanpa ujung panah sebagai penanda catatan (Note) yang ditempelkan ke node mana pun.',
    en: 'Straight subtle dashed tether with no endpoint marker for attaching freeform Notes to any concept card.',
  },
};

export const GUIDE_SHORTCUTS: GuideShortcut[] = [
  {
    keys: 'Click Node',
    action: {
      id: 'Membuka panel Node Details untuk mengedit isi, gambar, dan posisi panel node tersebut.',
      en: 'Opens the Node Details drawer to edit fields, reference images, and panel assignment.',
    },
  },
  {
    keys: 'Shift + Click',
    action: {
      id: 'Memilih beberapa node sekaligus agar bisa dikelompokkan ke dalam satu Panel baru lewat tombol Group.',
      en: 'Multi-selects several nodes so you can wrap them into one sequential Panel via Group.',
    },
  },
  {
    keys: 'Drag Handle',
    action: {
      id: 'Tarik titik kanan satu node ke titik kiri node lain untuk membuat garis penghubung otomatis sesuai fungsinya.',
      en: 'Drag from a node output handle to another input handle to create an auto-styled functional connector.',
    },
  },
  {
    keys: 'Ctrl / Cmd + Z',
    action: {
      id: 'Membatalkan perubahan terakhir (Undo). Gunakan Ctrl / Cmd + Shift + Z untuk mengulanginya (Redo).',
      en: 'Undoes the last canvas or concept edit. Press Ctrl / Cmd + Shift + Z to Redo.',
    },
  },
  {
    keys: 'Delete / Backspace',
    action: {
      id: 'Menghapus node, garis koneksi, atau bingkai panel yang sedang dipilih (menghapus panel tetap menjaga node di dalamnya).',
      en: 'Deletes the selected node, connector line, or panel frame (removing a panel preserves its member nodes).',
    },
  },
  {
    keys: 'Scroll / Pinch',
    action: {
      id: 'Memperbesar atau memperkecil kanvas. Gunakan tombol Fit Screen di dock bawah untuk menampilkan seluruh konsep.',
      en: 'Zooms in and out of the canvas. Use the Fit Screen button on the bottom dock to frame your full workflow.',
    },
  },
];

export const GUIDANCE_SECTIONS: GuideSection[] = [
  {
    id: 'quick-start',
    number: '01',
    title: {
      id: 'Alur Kerja Cepat dari Ide ke Produksi',
      en: 'Quick Start: Idea to Production',
    },
    shortTitle: {
      id: 'Alur Cepat',
      en: 'Quick Start',
    },
    summary: {
      id: 'Empat langkah sederhana untuk menyusun konsep video jenis apa pun—mulai dari film pendek, Reels/TikTok, iklan, animasi, hingga dokumenter.',
      en: 'Four simple steps to plan any video format—short film, Reels/TikTok, commercial, animation, explainer, or documentary.',
    },
    targetView: 'canvas',
    actionLabel: {
      id: 'Mulai di Canvas',
      en: 'Open Canvas',
    },
    keywords: ['mulai', 'start', 'workflow', 'alur', 'langkah', 'pemula', 'beginner', 'project', 'baru'],
    items: [
      {
        id: 'qs-1',
        title: {
          id: '1. Buat Proyek Baru atau Pakai Konsep Awal',
          en: '1. Start a New Concept or Explore the Sample',
        },
        description: {
          id: 'Klik judul proyek di kiri atas lalu pilih New Video Concept untuk memulai kanvas yang benar-benar bersih tanpa node lama, atau jelajahi contoh proyek yang sudah tersedia.',
          en: 'Click the project title in the top-left corner and choose New Video Concept for a completely clean empty canvas, or explore the built-in sample.',
        },
      },
      {
        id: 'qs-2',
        title: {
          id: '2. Susun Node & Bagi Menjadi Panel Berurutan',
          en: '2. Build Nodes & Organize into Sequential Panels',
        },
        description: {
          id: 'Tambahkan node Ide, Karakter, Lingkungan, Gaya Visual, Scene, dan Shot. Kelompokkan ke dalam Panel 01 sampai Panel akhir untuk membentuk alur cerita dari awal hingga akhir.',
          en: 'Add Idea, Character, Environment, Visual Style, Scene, and Shot nodes. Group them into Panel 01 through the ending panel to form a beginning-to-end flow.',
        },
      },
      {
        id: 'qs-3',
        title: {
          id: '3. Generate Prompt Universal dengan AI',
          en: '3. Generate Universal Image & Video Prompts',
        },
        description: {
          id: 'Klik Generate Prompts setelah konsep selesai. AI membaca seluruh node, urutan panel, dan gambar yang diunggah untuk membuat prompt Image & Video general yang bisa dipakai di berbagai platform AI.',
          en: 'Click Generate Prompts once your concept is ready. AI reads every node, panel sequence, and uploaded image to write universal Image & Video prompts usable across any generator.',
        },
      },
      {
        id: 'qs-4',
        title: {
          id: '4. Export File Konsep untuk AI Breakdown',
          en: '4. Export AI-Ready Concept Files',
        },
        description: {
          id: 'Buka Export di kanan atas untuk mengunduh file Markdown atau JSON terstruktur yang bisa langsung dimasukkan ke AI lain guna breakdown produksi dan pembuatan video.',
          en: 'Open Export in the top-right to download structured Markdown or JSON handoff files ready to feed into any AI model for scene breakdown and video generation.',
        },
      },
    ],
  },
  {
    id: 'canvas-nodes',
    number: '02',
    title: {
      id: 'Canvas & Fungsi Setiap Node',
      en: 'Canvas & Concept Nodes',
    },
    shortTitle: {
      id: 'Canvas & Node',
      en: 'Canvas & Nodes',
    },
    summary: {
      id: 'Canvas adalah ruang kerja visual utama tempat Anda merangkai elemen konsep video sebagai kartu node yang saling terhubung.',
      en: 'The Canvas is your visual workspace where every part of a video concept lives as an editable, connected card.',
    },
    targetView: 'canvas',
    actionLabel: {
      id: 'Buka Canvas',
      en: 'Go to Canvas',
    },
    keywords: [
      'canvas',
      'node',
      'idea',
      'story',
      'character',
      'environment',
      'visual style',
      'scene',
      'shot',
      'motion',
      'image prompt',
      'video prompt',
      'audio',
      'transition',
      'blueprint',
      'note',
      'add node',
      'arrange',
      'layout',
    ],
    showNodeReference: true,
    items: [
      {
        id: 'cn-add',
        title: {
          id: 'Menambah & Mengedit Node',
          en: 'Adding & Editing Nodes',
        },
        description: {
          id: 'Tekan tombol Add Node di dock bawah untuk memilih node inti (Idea, Character, Environment, Visual Style, Scene, Shot, Note) atau buka More production stages untuk tahap lanjutan. Klik node mana pun untuk mengedit detailnya di panel Node Details.',
          en: 'Press Add Node on the bottom dock to pick a core concept node or expand More production stages for detailed production cards. Click any node to edit its fields in Node Details.',
        },
      },
      {
        id: 'cn-arrange',
        title: {
          id: 'Merapikan Tata Letak & Undo/Redo',
          en: 'Auto-Arrange, Fit Screen & Undo/Redo',
        },
        description: {
          id: 'Gunakan tombol Fit Screen untuk memusatkan tampilan seluruh kanvas, tombol Arrange Layout untuk merapikan posisi node atau panel secara otomatis, serta Undo/Redo untuk kembali ke langkah sebelumnya.',
          en: 'Use Fit Screen to frame all nodes at once, Arrange Layout to cleanly align nodes or sequential panels, and Undo/Redo to step safely through changes.',
        },
      },
    ],
  },
  {
    id: 'sequential-panels',
    number: '03',
    title: {
      id: 'Panel Berurutan (Storyboard di Canvas)',
      en: 'Sequential Panels on Canvas',
    },
    shortTitle: {
      id: 'Panel Berurutan',
      en: 'Panels',
    },
    summary: {
      id: 'Bagi beberapa node ke dalam bingkai Panel 01, Panel 02, hingga Panel akhir seperti halaman komik atau storyboard film—cocok untuk semua jenis video.',
      en: 'Divide groups of nodes into sequential Panel 01 through Panel N frames like comic or film storyboard panels—flexible for any video genre.',
    },
    targetView: 'canvas',
    actionLabel: {
      id: 'Coba Panel di Canvas',
      en: 'Open Canvas',
    },
    keywords: ['panel', 'storyboard', 'urutan', 'sequence', 'group', 'komik', 'comic', 'frame', 'awal', 'akhir', 'resize'],
    items: [
      {
        id: 'sp-create',
        title: {
          id: 'Membuat & Mengelompokkan ke Panel',
          en: 'Creating & Grouping into Panels',
        },
        description: {
          id: 'Klik Add Panel di dock bawah untuk menambah panel baru secara berurutan, atau pilih 2+ node dengan Shift + Click lalu klik tombol Group untuk langsung membungkus node-node tersebut menjadi satu panel.',
          en: 'Click Add Panel on the bottom dock to append the next panel, or Shift + Click two or more nodes and press Group to wrap them directly into a panel.',
        },
      },
      {
        id: 'sp-manage',
        title: {
          id: 'Mengatur Urutan, Ukuran, & Catatan Beat',
          en: 'Reordering, Resizing & Beat Notes',
        },
        description: {
          id: 'Tarik node masuk atau keluar panel kapan saja. Gunakan panah kiri/kanan pada header panel untuk memindah urutan, tarik sudut bingkai saat panel dipilih untuk mengubah ukuran, dan isi catatan waktu/beat di bagian bawah panel.',
          en: 'Drag nodes into or out of panels freely. Use the left/right arrows on a panel header to reorder, drag corners when selected to resize, and add timing or beat notes in the panel footer.',
        },
        tip: {
          id: 'Menghapus bingkai panel hanya melepas bingkainya—semua node di dalamnya tetap aman dan tidak ikut terhapus.',
          en: 'Removing a panel frame only removes the container—all nodes inside stay safely on your canvas.',
        },
      },
      {
        id: 'sp-nav',
        title: {
          id: 'Navigasi Cepat Antar Panel',
          en: 'Quick Panel Sequence Bar',
        },
        description: {
          id: 'Saat proyek memiliki panel, strip urutan Panel 01 → Panel N muncul di kiri atas kanvas. Klik nomor panel mana pun untuk langsung memfokuskan kamera kanvas ke panel tersebut.',
          en: 'Whenever panels exist, a compact Panel 01 to Panel N navigator appears at the top-left of the canvas. Click any panel to smoothly focus the canvas viewport on it.',
        },
      },
    ],
  },
  {
    id: 'connector-lines',
    number: '04',
    title: {
      id: 'Arti Garis Penghubung Antar Node',
      en: 'Functional Connector Lines',
    },
    shortTitle: {
      id: 'Garis Koneksi',
      en: 'Connectors',
    },
    summary: {
      id: 'Setiap garis penghubung otomatis menyesuaikan bentuk, pola garis, warna, dan ujungnya mengikuti fungsi hubungan antar node—tidak semuanya tanda panah.',
      en: 'Each connector automatically adapts its curve, dash pattern, color, and endpoint symbol based on how the two nodes relate—not everything is an arrow.',
    },
    targetView: 'canvas',
    actionLabel: {
      id: 'Lihat di Canvas',
      en: 'View on Canvas',
    },
    keywords: ['garis', 'panah', 'arrow', 'connector', 'line', 'edge', 'koneksi', 'titik', 'diamond', 'ring', 'fungsi'],
    showConnectorReference: true,
    items: [
      {
        id: 'cl-auto',
        title: {
          id: 'Otomatis Mengikuti Fungsi Node',
          en: 'Automatic Functional Styling',
        },
        description: {
          id: 'Anda cukup menarik garis dari titik kanan node sumber ke titik kiri node tujuan. Sistem otomatis mengenali apakah hubungan tersebut adalah alur urutan, referensi aset, gaya visual, audio/transisi, kompilasi output, atau catatan.',
          en: 'Simply drag from any source output handle to a target input handle. The canvas automatically classifies whether the link represents sequence flow, asset reference, visual style, audio/FX, blueprint output, or a note.',
        },
      },
    ],
  },
  {
    id: 'node-images',
    number: '05',
    title: {
      id: 'Upload & Preview Gambar di Node',
      en: 'Node Image Upload & Preview',
    },
    shortTitle: {
      id: 'Gambar di Node',
      en: 'Node Images',
    },
    summary: {
      id: 'Tambahkan referensi visual (sketsa karakter, moodboard, lokasi, atau frame storyboard) langsung pada kartu node mana pun.',
      en: 'Attach visual references—character art, moodboards, locations, or storyboard frames—directly onto any node card.',
    },
    targetView: 'canvas',
    actionLabel: {
      id: 'Buka Canvas',
      en: 'Open Canvas',
    },
    keywords: ['gambar', 'image', 'upload', 'foto', 'preview', 'lightbox', 'referensi', 'visual', 'moodboard'],
    items: [
      {
        id: 'ni-upload',
        title: {
          id: 'Unggah Langsung dari Kartu atau Node Details',
          en: 'Upload Directly on a Card or Inspector',
        },
        description: {
          id: 'Klik ikon unggah gambar pada pojok kartu node di Canvas, atau buka panel Node Details lalu klik area Upload or drop image. Gambar langsung tampil sebagai pratinjau di dalam kartu node.',
          en: 'Click the image-upload icon on any node card or use the Upload or drop image area inside Node Details. The image immediately renders as an inline preview inside the card.',
        },
      },
      {
        id: 'ni-preview',
        title: {
          id: 'Preview Ukuran Penuh & Dipakai AI',
          en: 'Full-Size Preview & AI Context',
        },
        description: {
          id: 'Klik gambar di dalam kartu node untuk memperbesar ke tampilan layar penuh (lightbox). Gambar yang diunggah juga otomatis muncul di halaman Storyboard dan ikut dibaca saat AI membuat prompt.',
          en: 'Click the thumbnail inside any node card to inspect it full-size in the lightbox. Uploaded images also sync automatically to Storyboard frames and are included when generating AI prompts.',
        },
      },
    ],
  },
  {
    id: 'linked-storyboard',
    number: '06',
    title: {
      id: 'Storyboard Terhubung Dua Arah dengan Canvas',
      en: 'Two-Way Linked Storyboard',
    },
    shortTitle: {
      id: 'Storyboard',
      en: 'Storyboard',
    },
    summary: {
      id: 'Halaman Storyboard menampilkan proyek Anda dalam format urutan visual per panel/adegan dan selalu sinkron dua arah dengan Canvas.',
      en: 'The Storyboard view presents your concept as a sequential visual board and stays live-synced two-way with the Canvas.',
    },
    targetView: 'storyboard',
    actionLabel: {
      id: 'Buka Storyboard',
      en: 'Open Storyboard',
    },
    keywords: ['storyboard', 'link', 'sinkron', 'sync', 'panel', 'scene', 'shot', 'urutan', 'kartu', 'edit'],
    items: [
      {
        id: 'sb-sync',
        title: {
          id: 'Ubah di Storyboard, Canvas Ikut Berubah (dan Sebaliknya)',
          en: 'Edit Either Side, Both Stay in Sync',
        },
        description: {
          id: 'Mengganti judul panel, catatan beat, isi node, gambar referensi, memindahkan urutan panel, atau menambah node baru di halaman Storyboard langsung memperbarui posisi dan isi di Canvas secara real-time.',
          en: 'Renaming a panel, updating beat notes, editing card descriptions, uploading images, reordering panels, or adding new cards in Storyboard immediately updates the Canvas—and vice versa.',
        },
      },
      {
        id: 'sb-jump',
        title: {
          id: 'Lompat Langsung ke Node di Canvas',
          en: 'Jump Straight to Any Canvas Node',
        },
        description: {
          id: 'Gunakan tombol Inspect in Canvas pada kartu Storyboard untuk langsung berpindah ke node tersebut di Canvas dengan detailnya terbuka.',
          en: 'Use the Inspect in Canvas action on any Storyboard card to jump right to that node on the Canvas with its inspector open.',
        },
      },
    ],
  },
  {
    id: 'ai-prompts',
    number: '07',
    title: {
      id: 'Generate Prompt AI Universal (Image & Video)',
      en: 'Universal AI Prompt Generation',
    },
    shortTitle: {
      id: 'Prompt AI',
      en: 'AI Prompts',
    },
    summary: {
      id: 'Hasilkan prompt Image & Video yang bersifat umum (platform-agnostic) dari seluruh konsep Anda—bisa langsung disalin ke generator AI mana pun.',
      en: 'Synthesize universal, platform-agnostic Image & Video prompts from your full concept—ready to paste into any AI image or video tool.',
    },
    targetView: 'prompts',
    actionLabel: {
      id: 'Buka Prompts',
      en: 'Open Prompts',
    },
    keywords: ['prompt', 'ai', 'generate', 'image', 'video', 'general', 'universal', 'copy', 'salin', 'edit'],
    items: [
      {
        id: 'ap-gen',
        title: {
          id: 'Membaca Seluruh Konsep, Panel & Gambar',
          en: 'Reads Your Full Concept, Panels & Images',
        },
        description: {
          id: 'Di halaman Prompts (atau langsung lewat tombol Generate Prompts di Canvas), Anda dapat menambahkan arahan gaya tambahan lalu klik Generate Prompts with AI. Prompt disusun mengikuti urutan Panel 01 hingga akhir.',
          en: 'On the Prompts page (or directly via Generate Prompts on the Canvas), optionally add extra creative direction and click Generate Prompts with AI. Prompts follow your exact Panel 01 to end sequence.',
        },
      },
      {
        id: 'ap-edit',
        title: {
          id: 'Bebas Edit, Filter, & Salin Sekali Klik',
          en: 'Edit, Filter & Copy in One Click',
        },
        description: {
          id: 'Saring daftar berdasarkan Image Prompt, Video Prompt, atau Audio. Anda dapat menyalin satu prompt, menyalin semua prompt sekaligus, atau menyunting teks prompt lalu menyimpannya ke proyek.',
          en: 'Filter prompts by Image Prompt, Video Prompt, or Audio. Copy individual prompts, copy all at once, or edit and save customized wording directly inside the project.',
        },
      },
    ],
  },
  {
    id: 'ai-export',
    number: '08',
    title: {
      id: 'Export Paket Konsep untuk AI Breakdown',
      en: 'Export AI Handoff & Blueprint',
    },
    shortTitle: {
      id: 'Export AI',
      en: 'Export',
    },
    summary: {
      id: 'Unduh seluruh konsep video Anda menjadi file terstruktur yang siap diunggah ke AI lain untuk membuat breakdown adegan dan menghasilkan video.',
      en: 'Download your entire video concept as a structured file designed to be uploaded to any AI tool for production breakdown and video generation.',
    },
    targetView: 'blueprint',
    actionLabel: {
      id: 'Buka Export',
      en: 'Open Export',
    },
    keywords: ['export', 'download', 'file', 'json', 'markdown', 'md', 'txt', 'blueprint', 'breakdown', 'print', 'hermes', 'mcp', 'skill', 'install'],
    items: [
      {
        id: 'ex-handoff',
        title: {
          id: 'AI Concept Breakdown (.md & .json)',
          en: 'AI Concept Breakdown (.md & .json)',
        },
        description: {
          id: 'Gunakan halaman Export untuk mengunduh file Markdown atau JSON lengkap berisi instruksi breakdown AI, urutan panel dari awal hingga akhir, koneksi antar node, daftar gambar referensi, serta seluruh prompt.',
          en: 'Use the Export page to download a complete Markdown or JSON package containing AI breakdown instructions, ordered panels, node connections, reference image inventory, and all prompts.',
        },
      },
      {
        id: 'ex-hermes',
        title: {
          id: 'Install & Hubungkan ke Hermes Agent (MCP + SKILL.md)',
          en: 'Install & Connect in Hermes Agent (MCP + SKILL.md)',
        },
        description: {
          id: 'Buka bagian Install in Hermes Agent di halaman Export untuk menyinkronkan proyek aktif ke endpoint /mcp, menyalin konfigurasi ~/.hermes/config.yaml, atau mengunduh SKILL.md ke ~/.hermes/skills/ai-video-workflow-studio/.',
          en: 'Use the Install in Hermes Agent section in Export to sync your active project to /mcp, copy the ~/.hermes/config.yaml MCP block, or install SKILL.md into ~/.hermes/skills/ai-video-workflow-studio/.',
        },
      },
    ],
  },
  {
    id: 'projects-shortcuts',
    number: '09',
    title: {
      id: 'Manajemen Proyek & Pintasan Cepat',
      en: 'Projects & Keyboard Shortcuts',
    },
    shortTitle: {
      id: 'Proyek & Pintasan',
      en: 'Shortcuts',
    },
    summary: {
      id: 'Kelola banyak konsep video sekaligus dengan penyimpanan otomatis lokal dan pintasan interaksi yang mempercepat kerja Anda.',
      en: 'Manage multiple video concepts with automatic local saving and fast interaction shortcuts.',
    },
    targetView: 'projects',
    actionLabel: {
      id: 'Kelola Proyek',
      en: 'Manage Projects',
    },
    keywords: ['proyek', 'project', 'save', 'simpan', 'shortcut', 'pintasan', 'keyboard', 'undo', 'redo', 'delete', 'settings'],
    showShortcuts: true,
    items: [
      {
        id: 'ps-auto',
        title: {
          id: 'Penyimpanan Otomatis & Multi-Proyek',
          en: 'Auto-Save & Multiple Projects',
        },
        description: {
          id: 'Semua perubahan pada Canvas, Storyboard, gambar node, dan Prompt otomatis tersimpan di penyimpanan lokal browser Anda. Klik judul proyek di kiri atas untuk berpindah proyek, membuat proyek baru, atau membuka Settings.',
          en: 'Every edit across Canvas, Storyboard, node images, and Prompts auto-saves locally in your browser. Click the project title at top-left to switch projects, start a new concept, or open Settings.',
        },
      },
    ],
  },
];

/**
 * Pure client-side search helper for filtering guidance sections across titles,
 * summaries, items, and keywords in both Indonesian and English.
 */
export function filterGuidanceSections(
  sections: GuideSection[],
  rawQuery: string,
  lang: GuideLanguage
): GuideSection[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return sections;

  return sections.filter((section) => {
    const haystack = [
      section.number,
      section.title[lang],
      section.title.en,
      section.title.id,
      section.shortTitle[lang],
      section.summary[lang],
      ...section.keywords,
      ...section.items.flatMap((item) => [
        item.title[lang],
        item.description[lang],
        item.tip?.[lang] ?? '',
      ]),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(query);
  });
}
