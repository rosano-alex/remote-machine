export const profile = {
  name: "Alex Rosano",
  role: "Staff Software Engineer",
  subrole: "AI Platform & Distributed Systems Architect",
  email: "alex.rosano@gmail.com",
  location: "Chickamauga, GA",
  github: "https://github.com/rosano-alex",
  linkedin: "https://linkedin.com/in/alex-rosano/",
  resumeHref: "/alex-rosano-resume.pdf",
  // Handled by public/contact.php (served at /contact.php). Requires the production
  // host to execute PHP for that path and have a working mail() / MTA setup.
  formEndpoint: "/contact.php",
  availability: "Open to select staff-level consulting and advisory engagements.",
  summary1: "I've been building software since I was a kid. At Warner Bros. Discovery, I got to see projects through from start to finish, on products like Bleacher Report, NBA Digital, and March Madness Live. I like building apps and software that people use, and I thrive on user feedback.",
  summary2: "As a leader, I believe in keeping things simple. Over the years, I've learned plenty of hard lessons, and they've shaped how I work with others. I value transparency, remove obstacles for my team, and focus on creating an environment where people can do their best work.",
  summary3: "Outside of work, I enjoy making things with my hands. Whether I'm tinkering with hardware or woodworking. I'm happiest when I'm building something.",
};

export const stats = [
  { value: 18, suffix: "+", label: "Years building production systems" },
  { value: 8, suffix: "", label: "Platforms, one shared codebase" },
  { value: 600, suffix: "+", label: "Cable providers on platforms shipped" },
  { value: 4, suffix: "", label: "Concurrent video streams, one player" },
];

export const services = [
  {
    title: "Fractional Staff / Principal Engineering",
    description:
      "Architecture reviews, technical strategy, and system design for teams scaling past their first architecture.",
  },
  {
    title: "AI Platform & Agentic Systems",
    description:
      "Multi-agent orchestration, agentic workflow design, and evaluation pipelines built for production, not demos.",
  },
  {
    title: "Cross-Platform Product Architecture",
    description:
      "Single-codebase systems spanning mobile, TV, and web — shipped across eight platforms without duplicated logic.",
  },
  {
    title: "Engineering Leadership & Team Building",
    description:
      "Standards, review practices, and mentoring that let teams move fast without breaking trust.",
  },
];

export const pillars = [
  {
    title: "Radical Transparency",
    description:
      "Foster trust through clear communication of strategy, metrics, and risks.",
  },
  {
    title: "Build Systems, Not Heroes",
    description:
      "Design resilient architectures that reduce single points of failure.",
  },
  {
    title: 'Always "We"',
    description:
      "Champion shared ownership, cross-functional collaboration, and collective accountability.",
  },
];

export const skillGroups = [
  {
    label: "AI / ML",
    skills: [
      "Multi-agent orchestration",
      "Agentic workflows",
      "Prompt engineering",
      "Model evaluation",
    ],
  },
  {
    label: "Languages & Frameworks",
    skills: [
      "TypeScript",
      "JavaScript",
      "Python",
      "Kotlin",
      "Swift",
      "C#",
      "C++",
      "PHP",
      "React / React Native",
      "Node",
      "Express",
      "Next.js",
    ],
  },
  {
    label: "Data & Infrastructure",
    skills: [
      "PostgreSQL",
      "MySQL",
      "Kafka",
      "AWS",
      "Docker",
      "GraphQL / Apollo",
      "CI/CD",
      "Monorepos",
      "SSR",
    ],
  },
];

export const apps = [
  {
    name: "Bleacher Report",
    stack: "Android Native",
    platforms: ["Android"],
  },
  {
    name: "TNT Drama",
    stack: "React Native",
    platforms: ["Android", "iOS"],
  },
  {
    name: "March Madness Live",
    stack: "React Native",
    platforms: ["Xbox", "Fire TV", "Android TV"],
  },
];

export type ExperienceEntry = {
  company: string;
  role: string;
  dates: string;
  location?: string;
  standalone?: boolean;
  bullets?: string[];
  tech?: string[];
  image?: string;
  subRoles?: {
    team: string;
    role: string;
    bullets: string[];
    tech: string[];
    image?: string;
  }[];
};

export const experience: ExperienceEntry[] = [
  {
    company: "Fault-Tolerant Multi-Agent Orchestration System",
    role: "Software Initiative — Personal Project",
    dates: "May 2025 – June 2026",
    standalone: true,
    bullets: [
      "Designed a fault-tolerant multi-agent orchestration system with strict separation of strategy, validation, execution, and capital control — all agents fully isolated with immutable message-passing.",
      "Implemented governance and risk agents with veto power for real-time safety enforcement; designed red-team validation agents for stress testing and failure discovery.",
      "Engineered an execution layer controlling slippage, exposure, and risk with sub-second latency.",
    ],
    tech: ["PostgreSQL", "Kafka", "WebSockets", "Python", "React", "TypeScript", "LangChain"],
  },
  {
    company: "Warner Bros. Discovery",
    role: "Staff Software Engineer / Technical Lead",
    dates: "Mar 2011 – Feb 2025",
    location: "Atlanta, GA",
    subRoles: [
      {
        team: "Bleacher Report",
        role: "Staff Software Engineer",
        bullets: [
          "Defined the architectural vision for Bleacher Report, supporting large-scale consumer traffic and millions of users / requests per second.",
          "Architected and led development of the Android mobile app.",
          "Developed an OAuth service for desktop and mobile clients.",
          "Built two GraphQL subgraphs used for scores and user management.",
        ],
        tech: [
          "Apollo Server",
          "GraphQL",
          "Node",
          "TypeScript",
          "React",
          "Docker",
          "Kafka",
          "AWS",
          "Apollo Client",
          "PostgreSQL",
          "React Native",
          "Expo",
          "Kotlin",
          "Swift",
        ],
      },
      {
        team: "Estadio TNT Sports",
        role: "Staff Software Engineer",
        bullets: [
          "Architected multi-platform system supporting eight platforms(Samsung TV, LG TV, Fire TV, Xbox, Desktop, Android, iOS, Apple TV)",
          "Established engineering standards, review practices, and delivery processes across teams.",
          "Mentored and led frontend and backend teams through the project lifecycle.",
        ],
        tech: ["Apollo Server", "GraphQL", "Apollo Client", "React", "React Native", "TypeScript", "Node", "Docker", "AWS"],
      },
      {
        team: "NBA Digital",
        role: "Staff Software Engineer",
        bullets: [
          "Drove platform-wide improvements using Next.js SSR, resulting in faster page loads and improved user experience.",
          "Developed a highly optimized multi-view algorithm and video player capable of managing four concurrent video streams, multiple analytics platforms, and audio for NBA League Pass.",
          "Drove modernization initiatives spanning unit testing, React, and React Native.",
        ],
        tech: ["Express", "React", "TypeScript", "Node", "AWS", "Serverless", "Next.js", "React Native"],
      },
      {
        team: "March Madness Live",
        role: "Senior Engineer",
        bullets: [
          "Designed a cross-platform, single-codebase system for Xbox, Fire TV, and Android TV.",
          "Created a custom hardware router solution to accelerate local development and testing across devices.",
          "Built a library for cross-device TV remote control management used company-wide.",
          "Built a state management library based on Apollo Client's reactive variables.",
        ],
        tech: ["GraphQL", "React", "TypeScript", "C#", "Apollo Client"],
      },
      {
        team: "TVE Portal, In-House Video Player",
        role: "Senior Developer",
        bullets: [
          "Designed and built a TVE Client Portal used by over 600 cable providers to manage branding assets.",
          "Co-developed a custom in-house video player adopted across CNN, TNT, TBS, and Cartoon Network.",
        ],
        tech: ["Drupal", "PHP", "Java", "AWS", "JavaScript", "Flash"],
      },
    ],
  },
];

export const openSourceProjects = [
  {
    name: "lane-x",
    description:
      "High-performance reactive runtime for TypeScript. Queues reactive work through a priority-lane pipeline for a stable, predictable update order.",
    href: "https://github.com/rosano-alex/lane-x",
    note: "Claude AI used for comments, unit testing, and scaffolding",
  },
  {
    name: "typed-fsm",
    description: "Type-safe finite state machine library for TypeScript.",
    href: "https://github.com/rosano-alex/typed-fsm",
  },
  {
    name: "nfc-rn",
    description: "NFC reader/writer for Expo/React Native",
    href: "https://github.com/rosano-alex/nfc-rn",
  },
];
