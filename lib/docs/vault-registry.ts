export const DEFAULT_VAULT = 'mental-model';

export const MIN_SIDEBAR_WIDTH = 200;
export const DEFAULT_SIDEBAR_WIDTH = 280;
export const MAX_SIDEBAR_WIDTH = 460;
export const SIDEBAR_CSS_WIDTH_VAR = '--docs-sidebar-w';

export const DOCS_STORAGE_KEYS = {
  workspaces: 'docs-workspaces-v1',
  prefs: 'docs-ui-prefs-v1',
  recent: 'docs-recent-docs-v1',
  highlightedFolders: 'docs-highlighted-folders-v1',
  sidebarExpanded: 'docs-sidebar-expanded-v1',
  ttsPrefs: 'docs-tts-prefs-v1',
  scrollPositions: 'docs-scroll-positions-v1',
} as const;

export const VAULT_META: Readonly<
  Record<string, { readonly label: string; readonly order: number }>
> = {
  'mental-model': {
    label: 'Mental Models: Code, Decisions & Leverage',
    order: 1,
  },
  'ai-agents': { label: 'AI, LLM & Agent Systems', order: 2 },
  'systems-and-security': { label: 'Systems, Networking & Security', order: 3 },
  'backend-cloud': { label: 'Backend, Cloud & Infra', order: 4 },
  'developer-craft': { label: '2027 Developer Craft & Workflows', order: 5 },
  'product-growth': { label: 'Product, Frontend & Career', order: 6 },
  'frontier-tech': { label: 'Frontier & Specialized Tech', order: 7 },
  'sciences-and-arts': { label: 'Science, Math & Music Foundations', order: 8 },
  'life-wellness': { label: 'Life OS: Health, Mind & Living', order: 9 },
  'creator-studio': { label: 'Creator Studio: Camera & Vlog', order: 10 },
  blog: { label: 'Blog & Notes', order: 11 },
  interviews: { label: 'Technical Interviews', order: 12 },
};

export const CATEGORY_LABELS: Readonly<Record<string, string>> = {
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

export function formatVaultSlugLabel(slug: string): string {
  return slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
