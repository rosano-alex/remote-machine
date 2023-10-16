export type WorkItem = {
  tag: string;
  period: string;
  title: string;
  description: string;
  stack: string[];
  image: string;
};

export const workItems: WorkItem[] = [
  {
    tag: "Large-Scale Web · Platform",
    period: "WBD",
    title: "Bleacher Report Platform",
    description:
      "Set the architectural vision for a platform serving millions of users and requests per second. Led the Android app, built the shared OAuth service used across every client, shipped two GraphQL subgraphs for scores and user management, and rebuilt the Postgres layer for reliability.",
    stack: ["GraphQL", "Apollo", "Node", "React", "PostgreSQL", "AWS"],
    image: "/logo/BleacherReport.png",
  },
  {
    tag: "TV · Cross-Platform",
    period: "WBD",
    title: "Estadio / TNT Sports",
    description:
      "Architected one system spanning eight platforms (iOS, Android, Apple TV, Fire TV, Xbox, Samsung TV, LG TV, and desktop), and mentored the engineers who kept it that way, shaping decisions built to hold up years later.",
    stack: ["React Native", "GraphQL", "Apollo", "TypeScript", "Node"],
    image: "/logo/EsdtadioTNTSports.png",
  },
  {
    tag: "Streaming · Web Platform",
    period: "WBD",
    title: "NBA Digital · League Pass",
    description:
      "Drove platform-wide Next.js SSR adoption, cutting page load time by 35% and lifting organic search traffic by 43%. Built the multi-view League Pass player that runs four concurrent streams for 2M+ subscribers, with analytics wired in from the start rather than bolted on later.",
    stack: ["Next.js", "React", "TypeScript", "Node", "Express", "AWS"],
    image: "/logo/NbaLeaguePasss.png",
  },
  {
    tag: "Connected TV · Cross-Platform",
    period: "WBD",
    title: "March Madness Live",
    description:
      "Led the cross-platform React Native build that brought March Madness Live to Xbox, Fire TV, and Android TV, reaching 4M+ additional viewers. Two pieces of it outlived the tournament: a reactive state library on Apollo Client picked up by six teams, and a cross-device TV remote layer that ended duplicate input handling for seven more.",
    stack: ["React Native", "React", "TypeScript", "Apollo", "GraphQL", "C++"],
    image: "/logo/MarchMadnessLive.png",
  },
  {
    tag: "Agentic AI · Multi-Agent Systems",
    period: "2025",
    title: "Agentic Crypto Trading Platform",
    description:
      "An autonomous multi-agent trading system with hard separation between strategy, validation, execution, and governance. Independent agents share no state, so behavior stays deterministic, and a dedicated risk agent can block an unsafe trade before it ever reaches execution.",
    stack: ["Python", "TypeScript", "LangChain", "Pandas", "Redis", "Kafka", "Docker"],
    image: "/logo/CryptoTrader.png",
  },
  {
    tag: "Healthcare · Mobile",
    period: "2025 – 2026",
    title: "ClinLog · College of Nursing, UTC",
    description:
      "A React Native app for clinical documentation and simulation debrief, integrating directly with Gaumard manikin hardware. Built a synced replay system mapping every timestamped student action back to the simulation, plus a Drupal hub where staff review performance.",
    stack: ["React Native", "Expo", "TypeScript", "C#", "AWS", "Drupal"],
    image: "/logo/ClinLog.png",
  },
];

export type Pillar = {
  num: string;
  title: string;
  description: string;
};

export const pillars: Pillar[] = [
  {
    num: "01 / How I work",
    title: "Radical Transparency",
    description:
      "Trust comes from clear communication of strategy, metrics, and risk, not from being the only one who understands the system.",
  },
  {
    num: "02 / How I work",
    title: "Build Systems, Not Heroes",
    description:
      "Resilient architecture reduces single points of failure. If it only works because one person is awake, it isn't done yet.",
  },
  {
    num: "03 / How I work",
    title: 'Always "We"',
    description:
      "Shared ownership, cross-functional collaboration, and collective accountability, every time, not just when it's convenient.",
  },
]; 

export type TimelineRole = {
  title: string;
  role: string;
  description: string;
};

export type TimelineItem = {
  date: string;
  title: string;
  roleSub: string;
  roles?: TimelineRole[];
};

export const timeline: TimelineItem[] = [
  {
    date: "JAN 2025 – MAY 2026",
    title: "College of Nursing, University of Tennessee at Chattanooga",
    roleSub: "Contract / Consultant",
  },
  {
    date: "MAY 2025 – DEC 2025",
    title: "Agentic Crypto Trading Platform",
    roleSub: "Independent software initiative",
  },
  {
    date: "MAR 2011 – FEB 2025",
    title: "Warner Bros. Discovery",
    roleSub: "Atlanta, GA / Remote · Senior → Staff Software Engineer",
    roles: [
      {
        title: "Bleacher Report",
        role: "Staff Software Engineer",
        description:
          "Defined the architectural vision for a consumer platform supporting millions of users and requests per second; led the Android app and shared OAuth service.",
      },
      {
        title: "Estadio / TNT Sports",
        role: "Staff Software Engineer",
        description:
          "Architected a cross-platform system spanning eight platforms and mentored engineers on long-term architectural decisions.",
      },
      {
        title: "NBA Digital",
        role: "Staff Software Engineer",
        description:
          "Drove platform-wide Next.js SSR adoption and built a four-stream video player for League Pass; launched an AI proof-of-concept that grew revenue by $87K in its first weeks during COVID.",
      },
      {
        title: "March Madness Live",
        role: "Senior Engineer",
        description:
          "Led a cross-platform React Native system for Xbox, Fire TV, and Android TV, and built a cross-device TV remote library adopted company-wide.",
      },
      {
        title: "TVE Portal & In-House Video Player",
        role: "Senior Developer",
        description:
          "Built a client portal used by 600+ cable providers and co-developed a video player adopted across CNN, TNT, TBS, and Cartoon Network.",
      },
    ],
  },
];

export type SkillGroup = {
  title: string;
  skills: string[];
};

export const skillGroups: SkillGroup[] = [
  {
    title: "Mobile & Cross-Platform",
    skills: [
      "React Native",
      "Expo",
      "Swift",
      "Kotlin",
      "Apple TV",
      "Fire TV",
      "Android TV",
      "Xbox",
      "Samsung TV",
      "LG TV",
    ],
  },
  {
    title: "Application & Front-End",
    skills: [
      "TypeScript",
      "JavaScript",
      "React",
      "Next.js",
      "GraphQL",
      "Apollo",
      "Redux",
      "Zustand",
      "Node.js",
      "Express",
    ],
  },
  {
    title: "AI-Assisted Engineering",
    skills: [
      "Multi-agent orchestration",
      "Agentic workflows",
      "Prompt engineering",
      "Model development",
    ],
  },
  {
    title: "Platform, Data & Infra",
    skills: [
      "PostgreSQL",
      "MySQL",
      "Kafka",
      "AWS",
      "Docker",
      "CI/CD",
      "Monorepos",
      "SSR",
      "Python",
      "C#",
      "C++",
      "PHP",
    ],
  },
];

export type OssProject = {
  name: string;
  description: string;
  url: string;
};

export const ossProjects: OssProject[] = [
  {
    name: "nfc-rn",
    description: "NFC reader/writer for Expo & React Native.",
    url: "https://github.com/rosano-alex/nfc-rn",
  },
  {
    name: "lane-x",
    description: "High-performance reactive runtime for TypeScript.",
    url: "https://github.com/rosano-alex/lane-x",
  },
  {
    name: "typed-fsm",
    description: "Type-safe finite state machine library for TypeScript.",
    url: "https://github.com/rosano-alex/typed-fsm",
  },
];

export const site = {
  name: "Alex Rosano",
  email: "alex.rosano@gmail.com",
  github: "https://github.com/rosano-alex",
  location: "Chickamauga, GA",
};
