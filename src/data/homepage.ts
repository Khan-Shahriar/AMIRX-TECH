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
    tagline:
      'Fast, modern websites, web platforms, and mobile apps tailored to you.',
    shortDescription:
      'Fast, modern websites, web platforms, and mobile apps tailored to you.',
    fullDescription:
      'Fast, modern websites, web platforms, and mobile apps tailored to you.',
    capabilities: [
      'Personal & Portfolio Websites',
      'Custom Web Apps & PWAs',
      'Android, iOS & Cross-Platform Apps',
      'Interactive Dashboards & Portals',
    ],
    accentColor: 'blue',
    gradient: 'from-blue-600 to-cyan-500',
    glowColor: 'rgba(37, 99, 235, 0.28)',
  },
  {
    id: 'personal-software',
    name: 'Personal Software Solutions',
    shortName: 'Personal Software',
    tagline:
      'Purpose-built desktop software for personal productivity and organization.',
    shortDescription:
      'Purpose-built desktop software for personal productivity and organization.',
    fullDescription:
      'Purpose-built desktop software for personal productivity and organization.',
    capabilities: [
      'Windows & Cross-Platform Desktop Apps',
      'Personal Management Systems',
      'File & Data Management Tools',
      'Custom Utilities & Calculators',
    ],
    accentColor: 'cyan',
    gradient: 'from-cyan-500 to-blue-500',
    glowColor: 'rgba(6, 182, 212, 0.28)',
  },
  {
    id: 'automation',
    name: 'Automation Solutions',
    shortName: 'Automation',
    tagline: 'Smart workflows that handle repetitive tasks automatically.',
    shortDescription:
      'Smart workflows that handle repetitive tasks automatically.',
    fullDescription:
      'Smart workflows that handle repetitive tasks automatically.',
    capabilities: [
      'Desktop & Personal Workflow Automation',
      'Automated File & Document Processing',
      'App Integrations',
      'Scheduled Tasks & Smart Alerts',
    ],
    accentColor: 'violet',
    gradient: 'from-violet-600 to-blue-500',
    glowColor: 'rgba(124, 58, 237, 0.28)',
  },
  {
    id: 'smart-home',
    name: 'Smart Home & Connected Living',
    shortName: 'Smart Home',
    tagline:
      'Unified control for your lighting, environment, and connected home devices.',
    shortDescription:
      'Unified control for your lighting, environment, and connected home devices.',
    fullDescription:
      'Unified control for your lighting, environment, and connected home devices.',
    capabilities: [
      'Centralized Smart Home Dashboards',
      'Smart Lighting & Climate Control',
      'Automated Home Routines',
      'Mobile & Desktop Control Apps',
    ],
    accentColor: 'cyan',
    gradient: 'from-cyan-500 to-violet-500',
    glowColor: 'rgba(6, 182, 212, 0.25)',
  },
  {
    id: 'ai-intelligent',
    name: 'AI & Intelligent Solutions',
    shortName: 'AI Solutions',
    tagline:
      'Practical AI tools and personal assistants built for everyday productivity.',
    shortDescription:
      'Practical AI tools and personal assistants built for everyday productivity.',
    fullDescription:
      'Practical AI tools and personal assistants built for everyday productivity.',
    capabilities: [
      'Personal AI Assistants',
      'Intelligent Document Processing',
      'Personal Knowledge Management',
      'Custom AI-Powered Apps & Workflows',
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
      'Personal websites, custom web apps, and interactive portals engineered for speed and scale.',
    divisionId: 'web-mobile',
    divisionLabel: 'Web & Mobile',
    layoutRole: 'featured',
    highlights: [],
  },
  {
    id: 'mobile-apps',
    title: 'Mobile apps',
    description:
      'Native Android, iOS, and cross-platform apps designed for smooth everyday performance.',
    divisionId: 'web-mobile',
    divisionLabel: 'Web & Mobile',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'personal-desktop-suites',
    title: 'Desktop software',
    description:
      'Windows and cross-platform desktop applications built around your daily workflow.',
    divisionId: 'personal-software',
    divisionLabel: 'Personal Software',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'workflow-automation',
    title: 'Workflow automation',
    description:
      'Eliminate repetitive manual tasks with automated, scheduled workflows across your files and apps.',
    divisionId: 'automation',
    divisionLabel: 'Automation',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'smart-living-interfaces',
    title: 'Smart home',
    description:
      'Bring your smart lighting, sensors, and home devices together in one intuitive control dashboard.',
    divisionId: 'smart-home',
    divisionLabel: 'Smart Home',
    layoutRole: 'compact',
    highlights: [],
  },
  {
    id: 'applied-ai-systems',
    title: 'AI assistants',
    description:
      'Personal AI assistants, smart document tools, and custom AI integrations built for real-world use.',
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
    description:
      'Clean, intuitive interfaces designed around real everyday habits—no unnecessary complexity.',
    accent: 'blue',
  },
  {
    id: 'innovation-first',
    title: 'Innovation first',
    description:
      'Built on modern frameworks, automation, and AI to keep your tools ahead of the curve.',
    accent: 'cyan',
  },
  {
    id: 'intelligent-automation',
    title: 'Intelligent automation',
    description:
      'Save hours every week by automating routine file, data, and device tasks.',
    accent: 'violet',
  },
  {
    id: 'connected-experiences',
    title: 'Connected experiences',
    description:
      'One unified ecosystem connecting your web, mobile, desktop, and smart home tools.',
    accent: 'blue',
  },
  {
    id: 'scalable-solutions',
    title: 'Scalable solutions',
    description:
      'Reliable architecture engineered to grow effortlessly as your needs evolve.',
    accent: 'cyan',
  },
  {
    id: 'customer-focused',
    title: 'Customer-focused approach',
    description:
      'Direct, responsive support and continuous updates long after launch.',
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
    description:
      'We map out your goals, daily workflow, and exact requirements before writing a line of code.',
  },
  {
    step: '02',
    title: 'Plan & Design',
    description:
      'We design the interface, user experience, and technical architecture with clear milestones.',
  },
  {
    step: '03',
    title: 'Develop',
    description:
      'We engineer your product using fast, modern, production-ready technologies.',
  },
  {
    step: '04',
    title: 'Test & Refine',
    description:
      'We rigorously test speed, security, responsiveness, and usability across devices.',
  },
  {
    step: '05',
    title: 'Launch & Support',
    description:
      'We deploy smoothly and stay with you for updates, maintenance, and ongoing support.',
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
