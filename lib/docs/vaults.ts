import fs from 'fs';
import path from 'path';
import type {
  InterviewFile,
  InterviewFileMeta,
  InterviewCategory,
  InterviewMetaCategory,
  SearchIndexEntry,
  VaultInfo,
} from '@/types';
import {
  computeReadingStats,
  extractHeadings,
  extractSearchablePlainText,
  extractHtmlTitle,
  extractHtmlHeadings,
  extractHtmlPlainText,
} from './markdown-utils';
import {
  extractGlossarySearchData,
  parseFolderGlossary,
} from './glossary-utils';

const VAULTS_DIR = path.join(process.cwd(), 'public', 'vaults');

const VAULT_META: Record<string, { label: string; order: number }> = {
  interviews: { label: 'Technical Interviews', order: 1 },
  'mental-model': {
    label: 'Mental Models: Code, Decisions & Leverage',
    order: 2,
  },
  'ai-agents': { label: 'AI, LLM & Agent Systems', order: 3 },
  'systems-and-security': { label: 'Systems, Networking & Security', order: 4 },
  'backend-cloud': { label: 'Backend, Cloud & Infra', order: 5 },
  'developer-craft': { label: '2027 Developer Craft & Workflows', order: 6 },
  'product-growth': { label: 'Product, Frontend & Career', order: 7 },
  'frontier-tech': { label: 'Frontier & Specialized Tech', order: 8 },
  'sciences-and-arts': { label: 'Science, Math & Music Foundations', order: 9 },
  'life-wellness': { label: 'Life OS: Health, Mind & Living', order: 10 },
  'creator-studio': { label: 'Creator Studio: Camera & Vlog', order: 11 },
  blog: { label: 'Blog & Notes', order: 12 },
};

const CATEGORY_LABELS: Record<string, string> = {
  // Technical Interviews
  'ai-staff-interview-prep': '2027 AI & Staff Interview Prep',

  // Mental Models: Code, Decisions & Leverage
  'ai-era-code-xray': 'Post-Syntax Code X-Ray & Invariants',
  'auth-security-and-trust-boundaries':
    'Auth & Security: Keys, Valets & Bouncers',
  'bets-luck-and-power-laws':
    'Bets, Luck & Power Laws: Stop Playing for Averages',
  'business-domain-primitives': 'Business Logic: Ledgers, Sagas & Permissions',
  'engineering-judgment-and-evolution':
    'Engineering Judgment: Fences, Doors & Simplicity',
  'frontend-and-ui-physics': 'Frontend Frameworks, Reactivity & Frame Physics',
  'git-docker-and-infra-intuition':
    'Git, Docker & Cloud: Snapshots, Apartments & Thermostats',
  'http-network-and-browser-boundaries': 'Network, HTTP & Browser Boundaries',
  'incentives-games-and-signals':
    'Incentives, Games & Signals: Why People Do Weird Things',
  'js-ts-runtime-intuition': 'JS & TS Runtime: Wires, Backpacks & Sets',
  'leverage-deletion-and-focus':
    'Leverage, Deletion & Inversion: Do 10x Less, Win 10x More',
  'library-and-runtime-archetypes':
    'Library Archetypes: Onions, Hooks, ASTs & Streams',
  'reality-checks-and-ai-taste': 'Reality Checks, Napkin Math & AI Taste',
  'sql-and-database-intuition': 'Databases & SQL: Indexes, Locks & N+1',
  'state-caching-and-sync': 'State, Caching, Logs & Local-First Sync',
  'systems-thinking-and-tradeoffs':
    'Systems Thinking, Feedback Loops & Trade-Offs',
  general: 'Project Deep-Dives & HR Prep',
  'system-design': 'System Design',
  'system-design-zh': 'System Design (中文)',
  'data-model': 'System Design Data Models',
  'low-level-design': 'Low-Level Design',
  dsa: 'DSA (Python)',
  'leetcode-hot-100': 'LeetCode Hot 100',
  behavioral: 'Behavioral (STAR)',
  'staff-leadership': 'Staff+ Leadership',
  shopback: 'Company Prep - ShopBack',
  'shopback-zh': 'Company Prep - ShopBack (中文)',
  whatnot: 'Company Prep - Whatnot',

  // AI, LLM & Agent Systems
  'llm-pretraining-posttraining': 'LLM Pretraining, RLHF/GRPO & Multimodal',
  'llm-inference-gateway': 'LLM Inference, Gateways & FinOps',
  'agent-sandboxes-evals-security': 'Durable Agents, MCP, Sandboxes & Security',
  'agentic-engineering': 'Agentic Engineering',
  'ai-engineering': 'AI/ML Engineering',
  'ai-coding-tools': 'AI Coding Agents & Workflows',
  'doc-processing': 'Document Processing & Multimodal RAG',

  // Systems, Networking & Security
  'linux-kernel-and-os-internals': 'Linux Kernel, Memory & io_uring',
  'network-stack-and-protocols': 'Network Stack, QUIC & Packet Debugging',
  'vpn-tunnels-mesh-and-proxy-internals':
    'VPN Internals, WireGuard, Mesh & TUN Proxies',
  'homelab-self-hosting-and-personal-ai-infra':
    'Home Lab, Self-Hosting, NAS & Personal AI Infra',
  'appsec-cryptography-and-zero-trust': 'Applied Crypto, AppSec & Zero-Trust',
  'compilers-runtimes-and-memory-models': 'Compilers, GC & Memory Models',

  // 2027 Developer Craft & Workflows
  'macos-terminal-and-2027-toolchain': 'macOS, Ghostty & 2027 Native Toolchain',
  'git-internals-jujutsu-and-worktrees':
    'Git Internals, Worktrees & Jujutsu (jj)',
  'agentic-coding-workflows-2027': '2027 Agentic Harnesses, Hooks & MCP',
  'software-craft-refactoring-and-reliability':
    'Zero-Downtime Refactoring, DST & RFCs',
  'production-postmortems-and-legacy-rescue':
    'Production War Stories, Incident Playbooks & Legacy Rescue',

  // Backend, Cloud & Infra
  'database-runtime-internals': 'DB Internals, pgvector & Runtime Perf',
  'modern-backend': 'Modern Backend Architecture',
  concurrency: 'Concurrency & Multithreading',
  'observability-monitoring': 'Observability & OpenTelemetry',
  'platform-engineering': 'Platform Engineering & IDPs',
  'data-engineering': 'Data & Streaming Engineering',
  fullstack: 'Full-Stack Foundations',
  'cloud/aws': 'Cloud - AWS',
  'cloud/terraform': 'Cloud - Terraform',
  'cloud/cloudflare': 'Cloud - Cloudflare',
  'cloud/databases': 'Cloud - Databases',
  'cloud/caching': 'Cloud - Caching',
  'cloud/message-queues': 'Cloud - Message Queues',
  'cloud/gcp': 'Cloud - GCP',
  'cloud/azure': 'Cloud - Azure',
  'cloud/operations': 'Cloud - Operations',
  'cloud/docker': 'Cloud - Docker',
  'cloud/kubernetes': 'Cloud - Kubernetes',

  // Product, Frontend & Career
  'career-global-solopreneur': '2027 Career Moat, Global & Solopreneur',
  'b2b-sales-pricing-distribution-and-geo':
    'B2B Sales, Pricing, 0→1 Distribution & GEO/AEO',
  frontend: 'Frontend Core',
  'modern-frontend': 'Modern Frontend',
  'ui-ux-design': 'UI/UX & Design Systems',
  'web-business': 'Web Business Domains',
  'web-business-zh': 'Web Business Domains (中文)',

  // Frontier & Specialized Tech
  'cpu-gpu-programming': 'CPU/GPU & CUDA Programming',
  'quant-trading': 'Quantitative Trading',
  'audio-video-rtc': 'Audio/Video & WebRTC',
  robotics: 'Robotics & Control Systems',
  'embedded-iot': 'Embedded Systems & IoT',
  web3: 'Web3 & Smart Contracts',
  'web-game-dev': 'Web Game Development',

  // Science, Math & Music Foundations
  'mathematics-for-engineers': 'Applied Mathematics & Probability',
  'physics-of-everyday-world': 'Physics of the Everyday & Digital World',
  'chemistry-of-daily-life': 'Chemistry of Materials, Food & Life',
  'biology-genetics-and-evolution': 'Biology, Genetics, Immunity & Evolution',
  'music-theory-and-hiphop-science':
    'Music Theory, Acoustics & Hip-Hop Science',
  'economics-logic-and-world-models': 'Economics, Game Theory & World Models',
  'world-history-civilizations-and-art':
    'World History, Civilizations & Art Literacy',
  'global-languages-english-french-darija':
    'Global Languages: English, French & Darija',

  // Life OS: Health, Mind & Living
  'character-ethics-and-life-philosophy':
    'Character, Kindness & Life Philosophy (修身)',
  'deep-love-and-cross-cultural-partnership':
    'Deep Love & Cross-Cultural Partnership',
  'future-marriage-pregnancy-and-parenting':
    'Cross-Border Marriage, Pregnancy & Parenting',
  'social-warmth-charisma-and-humor': 'Social Warmth, Deep Listening & Humor',
  'personal-wealth-investing-and-housing':
    'Personal Wealth, Index Investing & Housing',
  'family-stewardship-and-legal-literacy':
    'Aging Parents Care & Adult Legal Shield',
  'home-maintenance-and-living-craft':
    'Apartment Hunting, Decluttering & DIY Fixes',
  'smooth-driving-car-math-and-roadtrips':
    'Smooth Driving, Car Math & Road Trips (丝滑驾驶与用车)',
  'everyday-pain-rehab-ent-dental-and-hospitals':
    'Pain Rehab, Eyes/Teeth/Hair & Hospitals (疼痛康复与三甲就医)',
  'chinese-etiquette-gifting-and-family-boundaries':
    'Chinese Etiquette, Gifting & Family Firewall (人情体面与边界)',
  'sensory-aesthetics-tea-scent-plants-and-pets':
    'Tea Science, Scent Aesthetics, Plants & Pets (茶香绿植与养宠)',
  'live-younger-enjoy-life': 'Live Younger & Enjoy Life (32+ 少年感)',
  'smart-life-hacks-and-deals': 'Smart Flights, Deals & Money-Saving Apps',
  'body-health-longevity': 'Human Body, Health & Longevity (32+)',
  'lean-muscle-and-physique': 'Lean Muscle & V-Taper Physique (薄肌塑形)',
  'intimacy-and-reproductive-health': 'Intimacy, Female Anatomy & Sex Ed',
  'psychology-positive-mindset': 'Psychology, Resilience & Mindset',
  'mens-ootd-style-guide': "Men's OOTD, Hip-Hop & Style System",
  'chinese-cooking': 'Chinese Cooking Mastery (中餐烹饪)',
  'self-care-smart-buying': 'Self-Care & High-ROI Buying Guide',
  'going-abroad-guide': 'Going Abroad Guide (中国人出国全攻略)',

  // Creator Studio: Camera & Vlog
  'iphone-osmo-pocket3': 'iPhone Pro & Osmo Pocket 3 Tricks',
  'portrait-photography-for-partner':
    'Photographing Your Partner (给女友拍照指南)',
  'personal-vlog-editing': 'Personal Vlogging, Editing & Archive',
  lifestyle: 'Video Production & Creator Craft',
};

function formatLabel(slug: string): string {
  return slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractTitle(
  content: string,
  filename: string,
  isHtml: boolean
): string {
  const fallback = formatLabel(filename.replace(/\.(md|html?)$/i, ''));
  if (isHtml) {
    return extractHtmlTitle(content, fallback);
  }
  const match = content.match(/^#\s+(.+)$/m);
  if (match) {
    return match[1].trim();
  }
  return fallback;
}

function readMarkdownFiles(
  dir: string,
  category: string,
  vaultName: string,
  isTopLevel = false
): readonly InterviewFile[] {
  try {
    const filenames = fs
      .readdirSync(dir)
      .filter((f) => /\.(md|html?)$/i.test(f))
      .sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      );

    return filenames.map((filename) => {
      const isHtml = /\.html?$/i.test(filename);
      const filePath = path.join(dir, filename);
      const content = fs.readFileSync(filePath, 'utf-8');
      const slugBase = filename.replace(/\.(md|html?)$/i, '');
      const slug = `${category}/${slugBase}`;
      const title = extractTitle(content, filename, isHtml);
      const publicPath = isTopLevel
        ? `/vaults/${vaultName}/${filename}`
        : `/vaults/${vaultName}/${category}/${filename}`;
      const statsInput = isHtml ? extractHtmlPlainText(content) : content;
      const { wordCount, readingMinutes } = computeReadingStats(statsInput);

      return {
        slug,
        filename,
        title,
        content,
        category,
        publicPath,
        wordCount,
        readingMinutes,
        kind: isHtml ? 'html' : 'markdown',
      };
    });
  } catch {
    return [];
  }
}

function readCategoryGlossary(
  dir: string,
  category: string,
  vaultName: string,
  isTopLevel = false
): InterviewFile | null {
  try {
    const filePath = path.join(dir, 'glossary.json');
    if (!fs.existsSync(filePath)) {
      return null;
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    const glossary = parseFolderGlossary(content, category);
    if (!glossary || glossary.entries.length === 0) {
      return null;
    }

    const publicPath = isTopLevel
      ? `/vaults/${vaultName}/glossary.json`
      : `/vaults/${vaultName}/${category}/glossary.json`;

    return {
      slug: `${category}/glossary`,
      filename: 'glossary.json',
      title: glossary.title,
      content,
      category,
      publicPath,
      wordCount: glossary.entries.length,
      readingMinutes: Math.max(1, Math.ceil(glossary.entries.length / 18)),
      kind: 'glossary',
    };
  } catch {
    return null;
  }
}

function resolveSafeVaultDir(vaultName: string): string | null {
  if (
    !vaultName ||
    vaultName.includes('..') ||
    vaultName.includes('/') ||
    vaultName.includes('\\')
  ) {
    return null;
  }
  const resolved = path.resolve(VAULTS_DIR, vaultName);
  if (!resolved.startsWith(`${VAULTS_DIR}${path.sep}`)) {
    return null;
  }
  return resolved;
}

export function getAvailableVaults(): readonly VaultInfo[] {
  try {
    const entries = fs.readdirSync(VAULTS_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory())
      .map((e) => ({
        name: e.name,
        label: VAULT_META[e.name]?.label ?? formatLabel(e.name),
      }))
      .sort((a, b) => {
        const orderA = VAULT_META[a.name]?.order ?? 999;
        const orderB = VAULT_META[b.name]?.order ?? 999;
        return orderA !== orderB
          ? orderA - orderB
          : a.label.localeCompare(b.label);
      });
  } catch {
    return [];
  }
}

export function getVaultFiles(vaultName: string): readonly InterviewFile[] {
  const vaultDir = resolveSafeVaultDir(vaultName);
  if (!vaultDir) {
    return [];
  }

  try {
    // Top-level .md files (flat vault structure)
    const topLevelMdFiles = readMarkdownFiles(
      vaultDir,
      vaultName,
      vaultName,
      true
    );
    const topLevelGlossary = readCategoryGlossary(
      vaultDir,
      vaultName,
      vaultName,
      true
    );
    const topLevelFiles = topLevelGlossary
      ? [...topLevelMdFiles, topLevelGlossary]
      : topLevelMdFiles;

    const entries = fs
      .readdirSync(vaultDir, { withFileTypes: true })
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      );
    const subdirFiles = entries
      .filter((entry) => entry.isDirectory() && entry.name !== 'imgs')
      .flatMap((entry) => {
        const subDir = path.join(vaultDir, entry.name);
        const mdFiles = readMarkdownFiles(subDir, entry.name, vaultName, false);
        const subGlossary = readCategoryGlossary(
          subDir,
          entry.name,
          vaultName,
          false
        );
        const directFiles = subGlossary ? [...mdFiles, subGlossary] : mdFiles;

        let nestedFiles: readonly InterviewFile[] = [];
        try {
          const nestedEntries = fs
            .readdirSync(subDir, { withFileTypes: true })
            .filter((e) => e.isDirectory())
            .sort((a, b) =>
              a.name.localeCompare(b.name, undefined, {
                numeric: true,
                sensitivity: 'base',
              })
            );
          nestedFiles = nestedEntries.flatMap((nested) => {
            const nestedDir = path.join(subDir, nested.name);
            const category = `${entry.name}/${nested.name}`;
            const nestedMdFiles = readMarkdownFiles(
              nestedDir,
              category,
              vaultName,
              false
            );
            const nestedGlossary = readCategoryGlossary(
              nestedDir,
              category,
              vaultName,
              false
            );
            return nestedGlossary
              ? [...nestedMdFiles, nestedGlossary]
              : nestedMdFiles;
          });
        } catch {
          nestedFiles = [];
        }

        return [...directFiles, ...nestedFiles];
      });

    return [...topLevelFiles, ...subdirFiles];
  } catch (error) {
    console.error(`Failed to read vault "${vaultName}":`, error);
    return [];
  }
}

export function getVaultCategories(
  vaultName: string
): readonly InterviewCategory[] {
  const files = getVaultFiles(vaultName);
  const categoryMap = new Map<string, InterviewFile[]>();

  for (const file of files) {
    let existing = categoryMap.get(file.category);
    if (!existing) {
      existing = [];
      categoryMap.set(file.category, existing);
    }
    existing.push(file);
  }

  return Array.from(categoryMap.entries()).map(([name, catFiles]) => ({
    name,
    label:
      CATEGORY_LABELS[name] ??
      (name === vaultName && categoryMap.size > 1
        ? 'Overview & Interactive Maps'
        : formatLabel(name)),
    files: catFiles,
  }));
}

export function getVaultMetadataCategories(
  vaultName: string
): readonly InterviewMetaCategory[] {
  return getVaultCategories(vaultName).map((cat) => ({
    name: cat.name,
    label: cat.label,
    files: cat.files.map((f): InterviewFileMeta => ({
      slug: f.slug,
      filename: f.filename,
      title: f.title,
      category: f.category,
      publicPath: f.publicPath,
      wordCount: f.wordCount,
      readingMinutes: f.readingMinutes,
      kind: f.kind,
    })),
  }));
}

export function getDocContent(vaultName: string, slug: string): string | null {
  const files = getVaultFiles(vaultName);
  return files.find((f) => f.slug === slug)?.content ?? null;
}

export function buildSearchIndex(): readonly SearchIndexEntry[] {
  const vaults = getAvailableVaults();
  const entries: SearchIndexEntry[] = [];

  for (const vault of vaults) {
    const categories = getVaultCategories(vault.name);
    for (const cat of categories) {
      for (const file of cat.files) {
        if (file.kind === 'glossary') {
          const parsedGlossary = parseFolderGlossary(file.content, cat.name);
          const glossarySearch = parsedGlossary
            ? extractGlossarySearchData(parsedGlossary)
            : { headings: [], text: '' };
          entries.push({
            vault: vault.name,
            vaultLabel: vault.label,
            category: cat.name,
            categoryLabel: cat.label,
            slug: file.slug,
            title: file.title,
            publicPath: file.publicPath,
            kind: file.kind,
            headings: glossarySearch.headings,
            text: glossarySearch.text,
          });
          continue;
        }

        const isHtml = file.kind === 'html';
        entries.push({
          vault: vault.name,
          vaultLabel: vault.label,
          category: cat.name,
          categoryLabel: cat.label,
          slug: file.slug,
          title: file.title,
          publicPath: file.publicPath,
          kind: file.kind,
          headings: isHtml
            ? extractHtmlHeadings(file.content)
            : extractHeadings(file.content),
          text: isHtml
            ? extractHtmlPlainText(file.content)
            : extractSearchablePlainText(file.content),
        });
      }
    }
  }

  return entries;
}
