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
    tagline: 'Websites, web apps and mobile apps.',
    shortDescription: 'Websites, web apps and mobile apps.',
    fullDescription: 'Websites, web apps and mobile apps.',
    capabilities: [
      'Personal and portfolio websites',
      'Custom web apps',
      'Android, iOS and cross-platform apps',
      'PWAs, portals and platforms',
    ],
    accentColor: 'blue',
    gradient: 'from-blue-600 to-cyan-500',
    glowColor: 'rgba(37, 99, 235, 0.28)',
  },
  {
    id: 'personal-software',
    name: 'Personal Software Solutions',
    shortName: 'Personal Software',
    tagline: 'Desktop software for personal productivity.',
    shortDescription: 'Desktop software for personal productivity.',
    fullDescription: 'Desktop software for personal productivity.',
    capabilities: [
      'Desktop apps',
      'Personal management systems',
      'Productivity software',
      'Custom utilities',
    ],
    accentColor: 'cyan',
    gradient: 'from-cyan-500 to-blue-500',
    glowColor: 'rgba(6, 182, 212, 0.28)',
  },
  {
    id: 'automation',
    name: 'Automation Solutions',
    shortName: 'Automation',
    tagline: 'Workflows that run themselves.',
    shortDescription: 'Workflows that run themselves.',
    fullDescription: 'Workflows that run themselves.',
    capabilities: [
      'Computer and workflow automation',
      'File and data processing',
      'App integrations',
      'Notifications and scheduling',
    ],
    accentColor: 'violet',
    gradient: 'from-violet-600 to-blue-500',
    glowColor: 'rgba(124, 58, 237, 0.28)',
  },
  {
    id: 'smart-home',
    name: 'Smart Home & Connected Living',
    shortName: 'Smart Home',
    tagline: 'Connected devices, one dashboard.',
    shortDescription: 'Connected devices, one dashboard.',
    fullDescription: 'Connected devices, one dashboard.',
    capabilities: [
      'Home control apps',
      'Smart device integration',
      'Home automation',
      'Centralized dashboards',
    ],
    accentColor: 'cyan',
    gradient: 'from-cyan-500 to-violet-500',
    glowColor: 'rgba(6, 182, 212, 0.25)',
  },
  {
    id: 'ai-intelligent',
    name: 'AI & Intelligent Solutions',
    shortName: 'AI Solutions',
    tagline: 'Intelligent assistants and AI-powered apps.',
    shortDescription: 'Intelligent assistants and AI-powered apps.',
    fullDescription: 'Intelligent assistants and AI-powered apps.',
    capabilities: [
      'Personal AI assistants',
      'AI-powered apps',
      'Intelligent productivity',
      'AI integrations',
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

export const SERVICES_SHOWCASE: ServiceShowcaseItem[] = [
  {
    id: 'custom-digital-platforms',
    title: 'Websites & web apps',
    description:
      'Personal sites, custom web apps and portals built to grow with you.',
    divisionId: 'web-mobile',
    divisionLabel: 'Web & Mobile',
    layoutRole: 'featured',
    highlights: [],
  },
  {
    id: 'mobile-apps',
    title: 'Mobile apps',
    description: 'Android, iOS and cross-platform apps.',
    divisionId: 'web-mobile',
    divisionLabel: 'Web & Mobile',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'personal-desktop-suites',
    title: 'Desktop software',
    description: 'Productivity tools and utilities made for how you work.',
    divisionId: 'personal-software',
    divisionLabel: 'Personal Software',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'workflow-automation',
    title: 'Workflow automation',
    description: 'Remove repetitive work with connected, scheduled workflows.',
    divisionId: 'automation',
    divisionLabel: 'Automation',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'smart-living-interfaces',
    title: 'Smart home',
    description: 'Control and connect your devices from one place.',
    divisionId: 'smart-home',
    divisionLabel: 'Smart Home',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'applied-ai-systems',
    title: 'AI assistants',
    description: 'Personal assistants and AI features inside your own apps.',
    divisionId: 'ai-intelligent',
    divisionLabel: 'AI & Intelligent',
    layoutRole: 'wide',
    highlights: [],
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
    title: 'Human-centered technology',
    description: 'Designed around people’s actual needs.',
    accent: 'blue',
  },
  {
    id: 'innovation-first',
    title: 'Innovation first',
    description: 'Modern solutions using emerging technologies.',
    accent: 'cyan',
  },
  {
    id: 'intelligent-automation',
    title: 'Intelligent automation',
    description: 'Simplifying repetitive tasks and workflows.',
    accent: 'violet',
  },
  {
    id: 'connected-experiences',
    title: 'Connected experiences',
    description: 'Bringing software, devices and services together.',
    accent: 'blue',
  },
  {
    id: 'scalable-solutions',
    title: 'Scalable solutions',
    description: 'Products and systems designed to grow.',
    accent: 'cyan',
  },
  {
    id: 'customer-focused',
    title: 'Customer-focused approach',
    description: 'Usability, reliability and support come first.',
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
    description: 'Understand your needs, goals and challenges.',
  },
  {
    step: '02',
    title: 'Plan & Design',
    description: 'Define the solution, architecture and experience.',
  },
  {
    step: '03',
    title: 'Develop',
    description: 'Build with modern technologies.',
  },
  {
    step: '04',
    title: 'Test & Refine',
    description: 'Validate quality, performance, security and usability.',
  },
  {
    step: '05',
    title: 'Launch & Support',
    description: 'Deliver the solution and support it after launch.',
  },
];

export type InsightCategory =
  | 'All'
  | 'Technology'
  | 'Innovation'
  | 'Company News'
  | 'Product Updates';

export const INSIGHT_CATEGORIES: InsightCategory[] = [
  'All',
  'Technology',
  'Innovation',
  'Company News',
  'Product Updates',
];
