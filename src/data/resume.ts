export type Accent = 'green' | 'mustard' | 'cyan' | 'red'

export interface Stat {
  value: string
  label: string
}

export interface Issue {
  id: string
  number: number
  title: string
  client: string
  role: string
  dates: string
  caption: string
  bullets: string[]
  tech?: string[]
  stat?: Stat
  accent: Accent
  wide?: boolean
}

export interface Project {
  name: string
  blurb: string
  href: string
}

export const profile = {
  firstName: 'Alex',
  lastName: 'Rosano',
  name: 'Alex Rosano',
  title: 'Staff Software Engineer',
  location: 'Chickamauga, GA',
  email: 'alex.rosano@gmail.com',
  phone: '(404) 509-5869',
  phoneHref: 'tel:+14045095869',
  website: 'alexrosano.dev',
  websiteHref: 'https://alexrosano.dev',
  github: 'github.com/rosano-alex',
  githubHref: 'https://github.com/rosano-alex',
  linkedin: 'linkedin.com/in/alex-rosano',
  linkedinHref: 'https://linkedin.com/in/alex-rosano',
  tagline:
    'Staff engineer and technical lead with 15+ years building high-scale, customer-facing software. iOS, Android, Apple TV, Fire TV, Xbox, Samsung TV and LG TV, often from a single codebase.',
}

export const skills = {
  ai: [
    'Multi-agent orchestration',
    'Agentic workflows',
    'Prompt engineering',
    'Strategy / execution / validation agent design',
    'AI-assisted coding tools',
    'Model evaluation',
  ],
  platform: [
    'CI/CD',
    'Release engineering',
    'Monorepos',
    'Local-development tooling',
    'Cross-team standards and library adoption',
    'Technical enablement',
  ],
  mobile: [
    'React Native',
    'Expo',
    'iOS (Swift)',
    'Android (Kotlin)',
    'Apple TV',
    'Fire TV',
    'Android TV',
    'Xbox',
    'Samsung TV',
    'LG TV',
    'Native module integration',
  ],
  frontend: [
    'TypeScript',
    'JavaScript',
    'React',
    'React Native',
    'Next.js',
    'GraphQL (Apollo Client/Server)',
    'Redux',
    'Zustand',
    'Node.js',
    'Express',
  ],
  infrastructure: ['PostgreSQL', 'MySQL', 'Kafka', 'AWS', 'Docker', 'SSR'],
}

const WBD = 'Warner Bros. Discovery'
const WBD_DATES = 'Atlanta, GA. Part of a Mar 2011 – Feb 2025 run at Warner Bros. Discovery'

export const issues: Issue[] = [
  {
    id: 'orchestration',
    number: 1,
    title: 'The Fault-Tolerant Multi-Agent Orchestration System',
    client: 'Software Initiative',
    role: 'Lead Engineer',
    dates: 'May 2025 – Oct 2026',
    caption: 'Meanwhile, a dozen agents wait for their orders...',
    bullets: [
      'Designed a fault-tolerant multi-agent orchestration system with strict separation of strategy, validation, execution and capital control. Every agent is fully isolated and talks only through immutable message-passing.',
      'Implemented governance and risk agents with veto power for real-time safety enforcement, and designed red-team validation agents for stress testing and failure discovery.',
      'Created a perception layer for data conditioning and regime classification, feeding parallel strategy agents that produce scored, immutable artifacts.',
      'Engineered an execution layer that controls slippage, exposure and risk with sub-second latency.',
    ],
    tech: ['PostgreSQL', 'Kafka', 'WebSockets', 'Python', 'React', 'TypeScript', 'LangChain'],
    stat: { value: 'Sub-second', label: 'execution latency' },
    accent: 'green',
    wide: true,
  },
  {
    id: 'bleacher-report',
    number: 2,
    title: 'Bleacher Report',
    client: WBD,
    role: 'Lead Engineer / Staff Software Engineer',
    dates: WBD_DATES,
    caption: 'Game night. The whole country refreshes at once...',
    bullets: [
      'Defined the architectural vision for Bleacher Report, supporting large-scale consumer traffic and millions of users and requests per second.',
      'Led the observability drive via Datadog.',
      'Developed the OAuth service for desktop and mobile clients.',
      'Built two GraphQL subgraphs used for scores and user management.',
      'Co-architected a new SQL schema for the entire site and assisted in the migration.',
    ],
    tech: [
      'Apollo Server',
      'GraphQL',
      'Node',
      'TypeScript',
      'React',
      'Docker',
      'Kafka',
      'AWS',
      'Apollo Client',
      'Rust',
      'PostgreSQL',
      'Terraform',
    ],
    stat: { value: 'Millions', label: 'of users and requests per second' },
    accent: 'mustard',
  },
  {
    id: 'estadio',
    number: 3,
    title: 'Estadio TNT Sports',
    client: WBD,
    role: 'Staff Software Engineer / Team Lead',
    dates: WBD_DATES,
    caption: 'Eight screens. One codebase. No excuses...',
    bullets: [
      'Architected a reusable multi-platform system supporting eight platforms from a single codebase: Samsung TV, LG TV, Fire TV, Xbox, Desktop, Android, iOS and Apple TV.',
      'Established engineering standards, review practices and delivery processes across teams.',
      'Mentored senior engineers, influencing architectural decision-making and long-term maintainability.',
      'Mentored and led frontend and backend teams through the project lifecycle.',
    ],
    tech: [
      'Apollo Server',
      'GraphQL',
      'Apollo Client',
      'React',
      'React Native',
      'TypeScript',
      'Node',
      'Docker',
      'AWS',
    ],
    stat: { value: '8 platforms', label: 'one codebase' },
    accent: 'red',
  },
  {
    id: 'nba',
    number: 4,
    title: 'NBA Digital',
    client: WBD,
    role: 'Staff Software Engineer / Team Lead',
    dates: WBD_DATES,
    caption: 'Four games tip off at the same time...',
    bullets: [
      'Drove platform-wide improvements using Next.js SSR, resulting in faster page loads and an improved user experience.',
      'Developed a highly optimized multi-view algorithm and video player capable of managing four concurrent video streams, multiple analytics platforms and audio for NBA League Pass.',
      'Drove modernization initiatives: unit testing, React and React Native.',
      'Hired and managed frontend and backend engineers for various NBA initiatives.',
    ],
    tech: ['Express', 'React', 'TypeScript', 'Node', 'AWS', 'Serverless', 'Next.js', 'React Native'],
    stat: { value: '4 streams', label: 'playing at once' },
    accent: 'cyan',
    wide: true,
  },
  {
    id: 'march-madness',
    number: 5,
    title: 'March Madness Live',
    client: WBD,
    role: 'Senior Engineer',
    dates: WBD_DATES,
    caption: 'Somewhere in the lab, a remote control blinks...',
    bullets: [
      'Designed a cross-platform, single-codebase system for Xbox, Fire TV and Android TV.',
      'Created a custom hardware router solution to accelerate local development and testing across devices.',
      'Built a library for cross-device TV remote control management, used company-wide.',
      "Built a state management library based on Apollo Client's reactive variables.",
    ],
    tech: ['GraphQL', 'React', 'TypeScript', 'C#', 'Apollo Client'],
    stat: { value: '3 consoles', label: 'one codebase' },
    accent: 'green',
  },
  {
    id: 'tve',
    number: 6,
    title: 'The TVE Portal & In-House Video Player',
    client: WBD,
    role: 'Senior Developer',
    dates: WBD_DATES,
    caption: 'In the beginning, there was cable...',
    bullets: [
      'Designed and built a TVE Client Portal used by over 600 cable providers to manage branding assets.',
      'Co-developed a custom in-house video player adopted across CNN, TNT, TBS and Cartoon Network.',
    ],
    tech: ['Drupal', 'PHP', 'Java', 'AWS'],
    stat: { value: '600+', label: 'cable providers' },
    accent: 'mustard',
  },
]

export const projects: Project[] = [
  {
    name: 'lane-x',
    blurb: 'High-performance reactive runtime for TypeScript',
    href: 'https://github.com/rosano-alex/lane-x',
  },
  {
    name: 'typed-fsm',
    blurb: 'Finite state machine library for TypeScript',
    href: 'https://github.com/rosano-alex/typed-fsm',
  },
  {
    name: 'service-spy',
    blurb: 'Debugging toolkit for server communication',
    href: 'https://github.com/rosano-alex/service-spy',
  },
]
