export type DivisionId =
  | 'web-mobile'
  | 'personal-software'
  | 'automation'
  | 'smart-home'
  | 'ai-intelligent';

export interface Division {
  id: DivisionId;
  name: string;
  shortName: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  capabilities: string[];
  accentColor: 'blue' | 'cyan' | 'violet';
  gradient: string;
  glowColor: string;
}

export const DIVISIONS: Division[] = [
  {
    id: 'web-mobile',
    name: 'Web & Mobile Development',
    shortName: 'Web & Mobile',
    tagline: 'Connected digital interfaces across every screen',
    shortDescription:
      'Responsive web platforms and fluid mobile applications engineered for clarity, speed, and everyday usability.',
    fullDescription:
      'We craft modern web applications and cross-platform mobile experiences that feel effortless from the first tap. Every interface is built around clean architecture, responsive performance, and human-centered interaction.',
    capabilities: [
      'Custom Web Applications & Progressive Platforms',
      'iOS & Android Mobile Experiences',
      'Design Systems & Interactive UI Engineering',
      'Cloud-Connected Sync & Real-Time Interfaces',
    ],
    accentColor: 'blue',
    gradient: 'from-blue-600 to-cyan-500',
    glowColor: 'rgba(37, 99, 235, 0.28)',
  },
  {
    id: 'personal-software',
    name: 'Personal Software Solutions',
    shortName: 'Personal Software',
    tagline: 'Focused desktop and personal productivity tools',
    shortDescription:
      'Dedicated desktop applications and personal software designed to simplify work, organization, and creative flow.',
    fullDescription:
      'Personal software should adapt to how individuals think and work—never the reverse. We build fast, distraction-free desktop utilities and personal productivity suites that respect your time and privacy.',
    capabilities: [
      'Native-Grade Desktop Applications',
      'Personal Productivity & Knowledge Workspaces',
      'Offline-First Sync & Local-First Speed',
      'Customizable Personal Tooling & Extensions',
    ],
    accentColor: 'cyan',
    gradient: 'from-cyan-500 to-blue-500',
    glowColor: 'rgba(6, 182, 212, 0.28)',
  },
  {
    id: 'automation',
    name: 'Automation Solutions',
    shortName: 'Automation',
    tagline: 'Intelligent workflows that remove repetitive friction',
    shortDescription:
      'Connected workflow engines and automated pipelines that turn multi-step routines into seamless background actions.',
    fullDescription:
      'We design resilient automation systems that connect apps, data sources, and daily triggers into reliable workflows—freeing people to focus on creative and high-value decisions.',
    capabilities: [
      'Visual Workflow & Trigger Orchestration',
      'Cross-App Data & Event Synchronization',
      'Scheduled & Event-Driven Background Tasks',
      'Reliable Error Handling & Observability',
    ],
    accentColor: 'violet',
    gradient: 'from-violet-600 to-blue-500',
    glowColor: 'rgba(124, 58, 237, 0.28)',
  },
  {
    id: 'smart-home',
    name: 'Smart Home & Connected Living',
    shortName: 'Smart Home',
    tagline: 'Ambient intelligence for modern living spaces',
    shortDescription:
      'Unified home control interfaces and connected device ecosystems that respond naturally to daily routines.',
    fullDescription:
      'Connected living works best when devices cooperate quietly in the background. Our smart home solutions unify lighting, climate, security, and presence into calm, intuitive control surfaces.',
    capabilities: [
      'Unified Home Control Dashboards',
      'Presence & Routine-Aware Scenes',
      'Cross-Protocol Device Interoperability',
      'Energy & Ambient Environment Insights',
    ],
    accentColor: 'cyan',
    gradient: 'from-cyan-500 to-violet-500',
    glowColor: 'rgba(6, 182, 212, 0.25)',
  },
  {
    id: 'ai-intelligent',
    name: 'AI & Intelligent Solutions',
    shortName: 'AI Solutions',
    tagline: 'Practical intelligence built for real-world clarity',
    shortDescription:
      'Adaptive AI assistants, semantic search, and intelligent decision systems integrated seamlessly into software.',
    fullDescription:
      'We build applied AI systems that augment human judgment without overwhelming the interface—combining natural language understanding, contextual reasoning, and transparent controls.',
    capabilities: [
      'Context-Aware AI Assistants & Copilots',
      'Intelligent Document & Knowledge Synthesis',
      'Predictive & Adaptive User Experiences',
      'Privacy-Conscious Model Orchestration',
    ],
    accentColor: 'violet',
    gradient: 'from-blue-600 via-cyan-500 to-violet-600',
    glowColor: 'rgba(124, 58, 237, 0.3)',
  },
];

export interface ServiceShowcaseItem {
  id: string;
  title: string;
  description: string;
  divisionId: DivisionId;
  divisionLabel: string;
  layoutRole: 'featured' | 'compact' | 'wide';
  highlights: string[];
}

/**
 * Configurable service showcase entries aligned with AMRIX Tech's five divisions.
 * Designed so services can be updated dynamically from a CMS or API in the future.
 */
export const SERVICES_SHOWCASE: ServiceShowcaseItem[] = [
  {
    id: 'custom-digital-platforms',
    title: 'Custom Web & Mobile Product Engineering',
    description:
      'End-to-end architecture, interactive UI design, and production engineering for customer-facing web platforms and mobile applications.',
    divisionId: 'web-mobile',
    divisionLabel: 'Web & Mobile Development',
    layoutRole: 'featured',
    highlights: ['Responsive Web & Mobile', 'Liquid-Glass Design Systems', 'Real-Time Cloud Sync'],
  },
  {
    id: 'personal-desktop-suites',
    title: 'Personal Productivity Software',
    description:
      'Fast, thoughtfully crafted desktop applications tailored for individual focus and daily organization.',
    divisionId: 'personal-software',
    divisionLabel: 'Personal Software Solutions',
    layoutRole: 'compact',
    highlights: ['Local-First Speed', 'Clean Interfaces'],
  },
  {
    id: 'workflow-automation',
    title: 'Connected Workflow Automation',
    description:
      'Eliminate repetitive manual steps with event-driven pipelines linking your tools and services.',
    divisionId: 'automation',
    divisionLabel: 'Automation Solutions',
    layoutRole: 'compact',
    highlights: ['Trigger Pipelines', 'Reliable Sync'],
  },
  {
    id: 'smart-living-interfaces',
    title: 'Smart Home Control Experiences',
    description:
      'Unified control surfaces and ambient routines that bring connected devices together effortlessly.',
    divisionId: 'smart-home',
    divisionLabel: 'Smart Home & Connected Living',
    layoutRole: 'compact',
    highlights: ['Unified Scenes', 'Device Harmony'],
  },
  {
    id: 'applied-ai-systems',
    title: 'Applied AI & Intelligent Assistants',
    description:
      'Purpose-built AI capabilities that summarize, route, and assist inside everyday applications.',
    divisionId: 'ai-intelligent',
    divisionLabel: 'AI & Intelligent Solutions',
    layoutRole: 'compact',
    highlights: ['Contextual AI', 'Human-in-the-Loop'],
  },
  {
    id: 'unified-ecosystem-architecture',
    title: 'Cross-Division Connected Architecture',
    description:
      'When your project spans mobile apps, desktop tools, smart devices, and intelligent automation, we unify them under one cohesive architecture.',
    divisionId: 'ai-intelligent',
    divisionLabel: 'Integrated Ecosystem',
    layoutRole: 'wide',
    highlights: ['Single Sign-On Ready', 'API-First Core', 'Scalable Foundation'],
  },
];

export interface ProductShowcaseItem {
  id: string;
  divisionId: DivisionId;
  divisionLabel: string;
  name: string;
  subtitle: string;
  description: string;
  capabilities: string[];
  mockupType: 'workspace' | 'automation' | 'smarthome' | 'ai';
  accent: 'blue' | 'cyan' | 'violet';
}

/**
 * Modular product presentation slots.
 * Replace or extend via API when commercial product records and screenshots are connected.
 */
export const FEATURED_PRODUCTS: ProductShowcaseItem[] = [
  {
    id: 'amrix-unified-workspace',
    divisionId: 'personal-software',
    divisionLabel: 'Personal Software Solutions',
    name: 'Personal Workspace Architecture',
    subtitle: 'Calm, high-clarity software built around daily focus',
    description:
      'Designed as a unified personal command center—combining notes, schedules, and lightweight project tracking in a responsive glassmorphic interface without visual clutter.',
    capabilities: [
      'Keyboard-first command palette & instant search',
      'Offline-ready local storage with seamless sync',
      'Adaptive light workspace with distraction-free modes',
    ],
    mockupType: 'workspace',
    accent: 'blue',
  },
  {
    id: 'amrix-flow-engine',
    divisionId: 'automation',
    divisionLabel: 'Automation Solutions',
    name: 'Visual Automation Studio',
    subtitle: 'Turn multi-step routines into effortless background flows',
    description:
      'A visual node-and-trigger interface that lets individuals connect everyday apps, notifications, and scheduled actions with transparent execution logs.',
    capabilities: [
      'Visual trigger-to-action flow builder',
      'Conditional branching and smart schedules',
      'Clear activity timeline and instant pause controls',
    ],
    mockupType: 'automation',
    accent: 'violet',
  },
  {
    id: 'amrix-living-hub',
    divisionId: 'smart-home',
    divisionLabel: 'Smart Home & Connected Living',
    name: 'Connected Living Interface',
    subtitle: 'One serene surface for ambient home environments',
    description:
      'Brings lighting, climate, energy awareness, and presence-based scenes together in an intuitive spatial dashboard designed for wall tablets, desktops, and phones.',
    capabilities: [
      'Room-by-room ambient status & quick scenes',
      'Morning, focus, and evening automated transitions',
      'Unified device health and energy overview',
    ],
    mockupType: 'smarthome',
    accent: 'cyan',
  },
];

export interface WhyChooseItem {
  id: string;
  title: string;
  description: string;
  accent: 'blue' | 'cyan' | 'violet';
}

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    id: 'human-centered',
    title: 'Human-Centered Technology',
    description:
      "Technology designed around people's actual needs—clear interfaces, thoughtful defaults, and zero unnecessary complexity.",
    accent: 'blue',
  },
  {
    id: 'innovation-first',
    title: 'Innovation First',
    description:
      'Modern solutions built with emerging technologies, refined engineering practices, and forward-looking architecture.',
    accent: 'cyan',
  },
  {
    id: 'intelligent-automation',
    title: 'Intelligent Automation',
    description:
      'Simplifying repetitive tasks and workflows so software works quietly in the background on your behalf.',
    accent: 'violet',
  },
  {
    id: 'connected-experiences',
    title: 'Connected Experiences',
    description:
      'Bringing software, devices, and services together into one coherent ecosystem across web, desktop, and home.',
    accent: 'blue',
  },
  {
    id: 'scalable-solutions',
    title: 'Scalable Solutions',
    description:
      'Products and systems designed to grow gracefully—from a single personal workflow to global consumer scale.',
    accent: 'cyan',
  },
  {
    id: 'customer-focused',
    title: 'Customer-Focused Approach',
    description:
      'Prioritizing usability, reliability, and responsive support throughout every stage of the product lifecycle.',
    accent: 'violet',
  },
];

export interface ProcessStage {
  step: string;
  title: string;
  description: string;
}

export const DEVELOPMENT_PROCESS: ProcessStage[] = [
  {
    step: '01',
    title: 'Discover',
    description: "Understand the customer's needs, goals, and everyday challenges.",
  },
  {
    step: '02',
    title: 'Plan & Design',
    description: 'Define the solution, system architecture, and intuitive user experience.',
  },
  {
    step: '03',
    title: 'Develop',
    description: 'Build reliable, high-performance software using modern technologies.',
  },
  {
    step: '04',
    title: 'Test & Refine',
    description: 'Validate quality, performance, security, and real-world usability.',
  },
  {
    step: '05',
    title: 'Launch & Support',
    description: 'Deliver the solution smoothly and provide ongoing care and evolution.',
  },
];

export type InsightCategory =
  | 'All'
  | 'Technology'
  | 'Innovation'
  | 'Company News'
  | 'Product Updates';

export interface InsightArticle {
  id: string;
  category: Exclude<InsightCategory, 'All'>;
  title: string;
  description: string;
  date: string;
  readingTime: string;
  accent: 'blue' | 'cyan' | 'violet';
}

export const INSIGHT_CATEGORIES: InsightCategory[] = [
  'All',
  'Technology',
  'Innovation',
  'Company News',
  'Product Updates',
];

/**
 * CMS-ready editorial insights structure for future administrative dashboard management.
 */
export const INSIGHTS_ARTICLES: InsightArticle[] = [
  {
    id: 'designing-calm-software',
    category: 'Technology',
    title: 'Designing Calm Software in an Over-Notified World',
    description:
      'How human-centered interface architecture reduces cognitive load while keeping powerful capabilities one click away.',
    date: 'Editorial Architecture',
    readingTime: '4 min read',
    accent: 'blue',
  },
  {
    id: 'five-divisions-one-vision',
    category: 'Company News',
    title: 'Five Divisions, One Unified Experience: The AMRIX Tech Ecosystem',
    description:
      'Connecting web & mobile apps, personal software, automation, smart living, and applied AI under one master brand.',
    date: 'Brand Perspective',
    readingTime: '5 min read',
    accent: 'cyan',
  },
  {
    id: 'ambient-automation-living',
    category: 'Innovation',
    title: 'Ambient Automation: When Smart Homes & Workflows Cooperate',
    description:
      'Exploring how context-aware triggers bridge personal productivity software with connected living spaces.',
    date: 'Research Note',
    readingTime: '6 min read',
    accent: 'violet',
  },
  {
    id: 'modular-product-foundation',
    category: 'Product Updates',
    title: 'Building a Modular Foundation for Future AMRIX Tech Products',
    description:
      'A look at the shared design language, accessibility standards, and API-first architecture powering our upcoming releases.',
    date: 'Platform Update',
    readingTime: '4 min read',
    accent: 'blue',
  },
];
