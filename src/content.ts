// Single source of truth for everything personal on the site: the game, panels, timeline,
// CV page and the AI chat all read from here. Source: content/Profile.pdf (LinkedIn export).

export type Country = 'Moldova' | 'Romania' | 'Belgium'

export type VehicleId = 'walk' | 'polo-2010' | 'jetta-hybrid-2013' | 'megane-sw-2010' | 'ct200h-2012' | 'tucson-2021'

export interface Vehicle {
  /** Display name, e.g. "VW Polo". */
  model: string
  year?: number
  colour: string
  /** Paint colour used by the 3D model. */
  colourHex: string
  body: 'on foot' | 'hatchback' | 'sedan' | 'estate' | 'compact hybrid hatchback' | 'SUV'
  note?: string
}

export interface Job {
  id: string
  company: string
  role: string
  location: string
  country: Country
  start: string // YYYY-MM
  end?: string // YYYY-MM, omitted = present
  highlights: string[]
  /** Technologies used there: an item each in the building's room in the 3D game, and a list on its card. */
  tech?: Tech[]
}

/** A technology at a job: its name and one short line about it (from the CV where it has one). */
export interface Tech {
  name: string
  note: string
}

export interface Education {
  id: string
  school: string
  degree: string
  field: string
  start: number
  end: number
}

/** The kind of building behind a stop in the 3D world (decoration: no text, no logos). */
export type BuildingKind = 'home' | 'office' | 'studio' | 'school' | 'college' | 'university' | 'post'

export interface Building {
  kind: BuildingKind
  /** Storeys (offices grow with the career: the same company's next stop is taller). Default 2. */
  floors?: number
  /** A glass tower rather than a block with windows (offices only). */
  glass?: boolean
  /**
   * The name over the entrance. Job and education stops show their company or school; set this for the others
   * (the start and the finish).
   */
  sign?: string
  /** The room inside, seen from above when you go in: furniture that fits what happened there (default by kind). */
  room?: RoomTheme
}

/** The rooms inside the buildings (3D game decoration; the stop's card carries the facts). */
export type RoomTheme =
  | 'home'
  | 'classroom'
  | 'lecture'
  | 'agency'
  | 'shop-dev'
  | 'game-studio'
  | 'it-class'
  | 'team'
  | 'open-plan'
  | 'kids'
  | 'meeting'

/** What the walking figure wears at a step of the journey (different garments, not only colours). */
export interface Outfit {
  /** T-shirt and polo: short sleeves; hoodie (with a hood) and shirt: long sleeves; polo and shirt have a collar. */
  top: 'tshirt' | 'hoodie' | 'polo' | 'shirt'
  topColour: string
  bottom: 'jeans' | 'chinos'
  bottomColour: string
  shoes: 'trainers' | 'shoes'
  shoesColour: string
  /** A backpack on his back, in this colour (the school years). */
  backpack?: string
}

export interface JourneySegment {
  /** Unique, stable id: used for keys, fast travel and deep links. */
  id: string
  /** What the checkpoint opens: the about card with where he was born (start), a job, a school, or contact (finish). */
  kind: 'job' | 'education' | 'about' | 'contact'
  /** Experience entry this checkpoint opens (kind 'job' only). */
  jobId?: string
  /** More roles at the same company, shown at the same stop (one building per company). */
  alsoJobIds?: string[]
  /** Education entry this checkpoint opens (kind 'education' only). */
  educationId?: string
  vehicle: VehicleId
  /** The building behind this stop in the 3D world. */
  building: Building
  /** Month the vehicle was in use from (milestone for the swap). */
  from?: string // YYYY-MM
  label: string
  /** What the figure wears from this stop on (and in its building). */
  outfit: Outfit
  /** Spoken (with Sound on) as you walk into its building, and shown as a caption: `src/assets/speech/<id>.mp3`. */
  speech: string
}

export interface Leg {
  country: Country
  flag: string
  /** The flag's three vertical stripes, left to right (border gates and bus stop signs in the 3D world). */
  flagColours: [string, string, string]
  /** The flag has a coat of arms on its middle band (Moldova's eagle holding the shield). */
  flagEmblem?: boolean
  segments: JourneySegment[]
  /** A vehicle swapped in after the country's last stop, just before its border (the one you leave the country in). */
  leaveIn?: { vehicle: VehicleId; from?: string }
}

export const profile = {
  name: 'Nicolae Girbu',
  headline: 'Senior Frontend Engineer | React & TypeScript | AI-Driven Engineering | Co-Founder @ Impact Academies Bruxelles',
  shortHeadline: 'Senior Frontend Engineer · React & TypeScript · AI-driven engineering',
  location: 'Brussels, Belgium',
  /** Where the journey begins: the first stop, before the start. */
  born: { year: '1997', country: 'Moldova' },
  about:
    "Frontend engineer with 10 years of experience building and shipping web products, from Drupal and Vue.js to senior React and TypeScript work and technical leadership. I lead developers, shape architecture, set coding standards and own releases on enterprise platforms, building reliable frontends for large and regulated customers such as banks. Recently I moved from AI-assisted coding to agentic engineering with Claude Code, Cursor, MCPs, skills and subagents, and added a custom package to my company's internal AI tool that automates a Jira ticket-to-pull-request workflow. I also co-founded an IT school for kids in Brussels, where I hire and manage teachers.",
  photo: { src: 'photo.jpg', alt: 'Portrait of Nicolae Girbu', width: 800, height: 800 },
}

/** Colours of the walking figure in the game, taken from the profile photo (short dark hair). Clothes: `outfit`. */
export const avatar = {
  skin: '#eec0a0',
  hair: '#3b2a20',
  eyes: '#3d2b1f',
  teeth: '#ffffff',
}

export const experience: Job[] = [
  {
    id: 'impact-academies',
    company: 'Impact Academies Bruxelles',
    role: 'Co-Founder',
    location: 'Brussels Metropolitan Area',
    country: 'Belgium',
    start: '2026-01',
    highlights: [
      'Opened an IT school for kids in April 2026: 72 students in 12 classes in under eight months.',
      'Hired and manage three teachers (curriculum, onboarding), coaching them with clear boundaries and direct, kind feedback. Also hire sales staff and run accounting, scheduling and operations.',
    ],
    tech: [
      { name: 'Scratch', note: 'Kids aged 5–10 make games and animations with Scratch.' },
      { name: 'Minecraft', note: 'Kids aged 5–7 make their first games in Minecraft.' },
      { name: 'Robotics', note: 'Kids build models and program construction robots.' },
      { name: 'Python', note: 'Kids aged 11–13 program games, apps and AI chatbots in Python.' },
      { name: 'Unity', note: 'Kids aged 11–13 build websites in HTML/CSS and work with Unity.' },
      { name: 'Blender', note: 'Teenagers aged 14–17 do 3D modelling with Blender.' },
    ],
  },
  {
    id: 'collibra',
    company: 'Collibra',
    role: 'Software Engineer',
    location: 'Brussels, Belgium',
    country: 'Belgium',
    start: '2025-09',
    end: '2026-11',
    highlights: [
      'Built React and TypeScript frontends with GraphQL for Data Marketplace, for large enterprise customers including banks and regulated companies, where a broken UI blocks critical work.',
      'Built configuration-driven UIs end to end: an admin settings page where customers configure how items display, saving those settings, and card lists rendered from GraphQL data using a configuration fetched from another endpoint.',
      'Covered features with accessibility work and unit, integration and end-to-end tests as part of daily work, catching bugs before the release branch.',
      'Stayed agile in sprints while feeding strict monthly and quarterly releases, using feature flags and proper release procedures.',
      'Supported self-hosted customers with strict firewalls, slower upgrade cycles and older versions, keeping customer-specific product versions backward compatible while meeting security and accessibility standards.',
      'Worked across a large, interconnected product with multiple squads, within the technical boundaries of the platform: shared UI components, backward compatibility and cross-team coordination with backend, QA, product and infrastructure teams.',
      'Presented Data Marketplace live on site to a pharmaceutical customer and received instant praise.',
      'Diagnosed production issues across frontend, backend, database and infrastructure by tracing logs, release versions and dependencies.',
      'Went from AI-assisted coding to agentic engineering: wrote custom Claude Code skills, then learned to manage subagents and context to get the most out of the tools.',
      "Added a custom package to the company's internal AI tool (built by the AI team) that runs the full ticket-to-PR flow: read the Jira task, implement it, create an environment, run tests on it, check the acceptance criteria, resolve issues, open the PR and publish findings.",
    ],
    tech: [
      { name: 'React + TypeScript', note: 'Built React and TypeScript frontends with GraphQL for Data Marketplace, for large enterprise customers including banks.' },
      { name: 'GraphQL', note: 'Card lists rendered from GraphQL data using a configuration fetched from another endpoint.' },
      { name: 'Claude Code / AI', note: "Went from AI-assisted coding to agentic engineering: custom Claude Code skills, subagents, and a ticket-to-PR package for the company's internal AI tool." },
      { name: 'Tests + accessibility', note: 'Covered features with accessibility work and unit, integration and end-to-end tests as part of daily work.' },
    ],
  },
  {
    id: 'amdaris',
    company: 'Amdaris',
    role: 'Senior Front End Developer',
    location: 'Timișoara, Romania',
    country: 'Romania',
    start: '2021-10',
    end: '2025-10',
    highlights: [
      'Built the React and TypeScript frontend of a custom recruitment CRM that replaced a 20-year-old legacy system, in a multi-year rollout to offices in 31 countries.',
      'Led a 4-person frontend group in a cross-functional team of up to 12 people: owned estimations and delivery, set daily priorities, was the final code reviewer, and stood in for the project manager, including Scrum Master ceremonies.',
      'Refactored the application with the team over about six months: fixed components where one change broke others, split the UI into configuration-driven components, shared and module components, hooks and providers, and pushed for a single styling method.',
      'Maintained a single shared codebase that served every region, with region-specific UI features guarded by feature flags, so offices could be onboarded in waves with low risk.',
      'Owned the quarterly release deployments, keeping rollouts of new features smooth across regions.',
      "Volunteered as a mentor on Amdaris's open mentoring platform: coached one developer through a hands-on project aimed at showing his seniority, and guided others with architecture-level hints and pseudo code.",
      'Wrote unit tests with Jest and React Testing Library for each component and function as part of daily work.',
      'Built complex GraphQL queries, implemented Server-Sent Events for real-time updates, and wrote a Chrome extension that improved work with a third-party integrated application.',
      'Worked with business analysts who turned client requirements into tasks, and decided with the team how to implement them, in an Agile setting.',
    ],
    tech: [
      { name: 'React + TypeScript', note: 'Built the React and TypeScript frontend of a custom recruitment CRM that replaced a 20-year-old legacy system.' },
      { name: 'GraphQL + SSE', note: 'Built complex GraphQL queries and implemented Server-Sent Events for real-time updates.' },
      { name: 'Jest + RTL', note: 'Wrote unit tests with Jest and React Testing Library for each component and function.' },
      { name: 'Chrome extension', note: 'Wrote a Chrome extension that improved work with a third-party integrated application.' },
    ],
  },
  {
    id: 'it-school',
    company: 'IT School',
    role: 'Web Development Instructor',
    location: 'Romania',
    country: 'Romania',
    start: '2022-02',
    end: '2023-04',
    highlights: [
      'Prepared high-quality presentations and exercises for each lesson.',
      'Supported students who wanted to go further.',
      'Explained concepts and theory through everyday analogies, making sure everyone understood.',
      'Applied different teaching techniques to get the most attention and involvement from students.',
      'Built starter projects together with students.',
      'Passed the Romanian Ministry of Education trainer exam.',
    ],
    tech: [
      { name: 'HTML', note: 'Taught at IT School, 2022–2023.' },
      { name: 'CSS', note: 'Taught at IT School, 2022–2023.' },
      { name: 'JavaScript', note: 'Taught at IT School, 2022–2023.' },
      { name: 'React', note: 'Taught at IT School, 2022–2023.' },
    ],
  },
  {
    id: 'jivy-group',
    company: 'Jivy Group',
    role: 'Front End Developer',
    location: 'Chișinău, Moldova',
    country: 'Moldova',
    start: '2021-02',
    end: '2021-10',
    highlights: [
      'Created cross-browser live casino games in React.',
      'Wrote well-structured code using TypeScript or Flow.',
      'Used Git version control to keep the workflow clear.',
      'Worked well independently and in a team to solve problems.',
      'Took part in creating an efficient, readable and reliable architecture for the "core" of the games.',
    ],
    tech: [
      { name: 'React', note: 'Created cross-browser live casino games in React.' },
      { name: 'TypeScript', note: 'Wrote well-structured code using TypeScript or Flow.' },
      { name: 'Flow', note: 'Wrote well-structured code using TypeScript or Flow.' },
    ],
  },
  {
    id: 'planeo',
    company: 'planeo | F & P GmbH',
    role: 'Frontend Web Developer',
    location: 'Chișinău, Moldova',
    country: 'Moldova',
    start: '2020-09',
    end: '2021-02',
    highlights: [
      'Refactored a large Magento e-commerce site step by step using Vue.js and Nuxt.',
      'Wrote well-structured code using TypeScript.',
      'Worked accurately and was actively involved in Git flow.',
      'Executed tasks, described results in the changelog and tasks, and logged time to keep the work process transparent.',
      'Worked well independently and in a team to solve problems.',
      'Kept up with new standards, technologies and trends in web development.',
      'Implemented software changes based on specific design specifications.',
    ],
    tech: [
      { name: 'Vue.js', note: 'Refactored a large Magento e-commerce site step by step using Vue.js and Nuxt.' },
      { name: 'Nuxt', note: 'Refactored a large Magento e-commerce site step by step using Vue.js and Nuxt.' },
    ],
  },
  {
    id: 'indrivo-frontend',
    company: 'INDRIVO',
    role: 'Frontend Developer',
    location: 'Chișinău, Moldova',
    country: 'Moldova',
    start: '2019-07',
    end: '2020-09',
    highlights: [
      'Implemented pixel-perfect user interfaces for .NET platforms using Vue.js.',
      'Worked consistently with client satisfaction in mind.',
      'Multitasked effectively and prioritised projects according to need.',
      'Implemented software changes based on specific design specifications.',
      'Worked independently while also being an effective and enthusiastic collaborator.',
      'Helped achieve a consistent look and visual theme across the website by promoting uniform fonts, formatting, images and layout.',
      'Identified, diagnosed and fixed website problems, including broken links, typographical errors and formatting issues.',
    ],
  },
  {
    id: 'indrivo-drupal',
    company: 'INDRIVO',
    role: 'Full stack Drupal developer',
    location: 'Chișinău, Moldova',
    country: 'Moldova',
    start: '2017-04',
    end: '2020-09',
    highlights: [
      'Created Drupal websites from scratch.',
      'Delivered fully customisable websites to customers.',
      'Fixed bugs across different Drupal websites.',
      'Developed complex Drupal Views queries.',
    ],
    tech: [
      { name: 'Drupal', note: 'Created Drupal websites from scratch and developed complex Drupal Views queries.' },
      { name: 'JavaScript', note: 'Learnt at INDRIVO, 2017–2020.' },
      { name: 'jQuery', note: 'Learnt at INDRIVO, 2017–2020.' },
      { name: 'Vue.js', note: 'Implemented pixel-perfect user interfaces for .NET platforms using Vue.js.' },
    ],
  },
]

export const education: Education[] = [
  { id: 'ase', school: 'Academy of Economic Studies of Moldova', degree: 'Honours Bachelor Degree', field: 'Informatics', start: 2016, end: 2020 },
  { id: 'cfb', school: 'College of Finance and Banking', degree: 'Professional bachelor', field: 'Informatics', start: 2013, end: 2017 },
]

export const skills = {
  top: ['Team Leadership', 'Engineering', 'AI coding'],
  stack: [
    'React',
    'TypeScript',
    'GraphQL',
    'Vue.js',
    'Nuxt',
    'Drupal',
    'Jest',
    'React Testing Library',
    'Feature flags',
    'Accessibility',
    'Claude Code',
    'Cursor',
    'MCPs and subagents',
  ],
}

export const languages = [{ name: 'French', level: 'Elementary' }]

export const certifications = ['Building a Scalable Monorepo with JavaScript and TypeScript', 'Claude Academy: Claude Code 101']

export const vehicles: Record<VehicleId, Vehicle> = {
  walk: { model: 'On foot', colour: 'n/a', colourHex: '#f59e0b', body: 'on foot' },
  'polo-2010': { model: 'VW Polo', year: 2010, colour: 'grey', colourHex: '#8a9099', body: 'hatchback', note: 'facelift' },
  'jetta-hybrid-2013': { model: 'VW Jetta Hybrid', year: 2013, colour: 'grey', colourHex: '#7d838c', body: 'sedan' },
  'megane-sw-2010': { model: 'Renault Mégane SW', year: 2010, colour: 'dark blue', colourHex: '#1e2f5c', body: 'estate' },
  'ct200h-2012': { model: 'Lexus CT200h', year: 2012, colour: 'grey', colourHex: '#868b93', body: 'compact hybrid hatchback' },
  'tucson-2021': { model: 'Hyundai Tucson', year: 2021, colour: 'black', colourHex: '#15171a', body: 'SUV' },
}

/** The career road trip. Car-swap months are approximate milestones; edit freely. */
export const journey: Leg[] = [
  {
    country: 'Moldova',
    flag: '🇲🇩',
    flagColours: ['#0046ae', '#ffd200', '#cc092f'],
    flagEmblem: true,
    segments: [
      { id: 'start', kind: 'about', label: 'Home: born 1997', vehicle: 'walk', building: { kind: 'home', sign: '1997', room: 'home' }, speech: 'This is where it starts: Moldova, 1997. Every journey starts somewhere. Walk to the green spots to read a little more about me.', outfit: { top: 'tshirt', topColour: '#222629', bottom: 'jeans', bottomColour: '#2f3d55', shoes: 'trainers', shoesColour: '#f2f2ee' } },
      { id: 'cfb', kind: 'education', educationId: 'cfb', vehicle: 'walk', label: 'College of Finance and Banking', building: { kind: 'college', room: 'classroom' }, speech: 'The College of Finance and Banking, 2013 to 2017: a professional bachelor\'s in Informatics.', outfit: { top: 'hoodie', topColour: '#9cc7a4', bottom: 'jeans', bottomColour: '#3a4d6b', shoes: 'trainers', shoesColour: '#f2f2ee', backpack: '#b5413a' } },
      { id: 'ase', kind: 'education', educationId: 'ase', vehicle: 'walk', label: 'Academy of Economic Studies', building: { kind: 'university', room: 'lecture' }, speech: 'The Academy of Economic Studies of Moldova, 2016 to 2020: an honours bachelor\'s in Informatics, studied alongside my first job.', outfit: { top: 'hoodie', topColour: '#9dbfe0', bottom: 'jeans', bottomColour: '#2f3d55', shoes: 'trainers', shoesColour: '#f2f2ee', backpack: '#2c3e50' } },
      {
        id: 'indrivo',
        kind: 'job',
        jobId: 'indrivo-drupal',
        alsoJobIds: ['indrivo-frontend'],
        vehicle: 'polo-2010',
        from: '2019-07',
        label: 'INDRIVO',
        speech: 'INDRIVO, in Chișinău, 2017 to 2020. My first job: I built Drupal websites from scratch, then moved to the front end, building pixel-perfect interfaces in Vue.js.', outfit: { top: 'tshirt', topColour: '#8a8f96', bottom: 'jeans', bottomColour: '#2f3d55', shoes: 'trainers', shoesColour: '#e8e8e2' },
        building: { kind: 'office', floors: 2, room: 'agency' },
      },
      { id: 'planeo', kind: 'job', jobId: 'planeo', vehicle: 'jetta-hybrid-2013', from: '2020-09', label: 'planeo', building: { kind: 'office', floors: 3, room: 'shop-dev' }, speech: 'planeo, 2020 to 2021: I refactored a large Magento shop step by step, with Vue.js and Nuxt.', outfit: { top: 'tshirt', topColour: '#1f2d4d', bottom: 'jeans', bottomColour: '#3a4d6b', shoes: 'trainers', shoesColour: '#e8e8e2' } },
      { id: 'jivy-group', kind: 'job', jobId: 'jivy-group', vehicle: 'jetta-hybrid-2013', label: 'Jivy Group', building: { kind: 'studio', room: 'game-studio' }, speech: 'Jivy Group, 2021: live casino games, built in React to work in every browser.', outfit: { top: 'tshirt', topColour: '#6e1f2c', bottom: 'jeans', bottomColour: '#2f3d55', shoes: 'trainers', shoesColour: '#e8e8e2' } },
    ],
    leaveIn: { vehicle: 'megane-sw-2010', from: '2021-10' },
  },
  {
    country: 'Romania',
    flag: '🇷🇴',
    flagColours: ['#002b7f', '#fcd116', '#ce1126'],
    segments: [
      { id: 'it-school', kind: 'job', jobId: 'it-school', vehicle: 'megane-sw-2010', label: 'IT School', building: { kind: 'school', room: 'it-class' }, speech: 'IT School in Romania, 2022 to 2023: I was a teacher there. I helped students learn programming, from HTML, CSS and JavaScript to React, so they could find a job in tech.', outfit: { top: 'polo', topColour: '#2e6f5e', bottom: 'jeans', bottomColour: '#2f3d55', shoes: 'trainers', shoesColour: '#f2f2ee' } },
      { id: 'amdaris', kind: 'job', jobId: 'amdaris', vehicle: 'ct200h-2012', from: '2023-04', label: 'Amdaris', building: { kind: 'office', floors: 3, room: 'team' }, speech: 'Amdaris, in Timișoara: four years as a senior front end developer. I built the React and TypeScript front end of a recruitment CRM that replaced a twenty-year-old system.', outfit: { top: 'shirt', topColour: '#a9c8e8', bottom: 'chinos', bottomColour: '#3b3a36', shoes: 'shoes', shoesColour: '#3a2619' } },
    ],
    leaveIn: { vehicle: 'tucson-2021', from: '2025-01' },
  },
  {
    country: 'Belgium',
    flag: '🇧🇪',
    flagColours: ['#000000', '#fdda24', '#ef3340'],
    segments: [
      { id: 'collibra', kind: 'job', jobId: 'collibra', vehicle: 'tucson-2021', label: 'Collibra', building: { kind: 'office', floors: 3, glass: true, room: 'open-plan' }, speech: 'Collibra, in Brussels. Here I learned to build for banks and regulated companies, where a blocking issue is never acceptable, and to work inside an enormous ecosystem of connected products and teams.', outfit: { top: 'shirt', topColour: '#f4f4f1', bottom: 'chinos', bottomColour: '#1f2a44', shoes: 'shoes', shoesColour: '#22201e' } },
      { id: 'impact-academies', kind: 'job', jobId: 'impact-academies', vehicle: 'tucson-2021', label: 'Impact Academies Bruxelles: now', building: { kind: 'school', room: 'kids' }, speech: 'Impact Academies Bruxelles: what I\'m building now. I co-founded an IT school for kids. It opened in April 2026, and has grown to 72 students in 12 classes in under eight months.', outfit: { top: 'tshirt', topColour: '#1b1d20', bottom: 'jeans', bottomColour: '#1e2533', shoes: 'trainers', shoesColour: '#f2f2ee' } },
      { id: 'finish', kind: 'contact', label: 'Finish: contact', vehicle: 'tucson-2021', building: { kind: 'post', sign: 'Contact', room: 'meeting' }, speech: 'You\'ve reached the end of the road. Thanks for coming along! If you\'d like to talk, my contact details are right here.', outfit: { top: 'tshirt', topColour: '#1b1d20', bottom: 'jeans', bottomColour: '#1e2533', shoes: 'trainers', shoesColour: '#f2f2ee' } },
    ],
  },
]

/**
 * Past the finish the road goes on, but it is closed: a road-works fence with this sign. The timeline says the same in
 * HTML.
 */
export const roadAhead = { sign: 'Unknown future', note: 'Past the finish the road goes on: road works ahead, unknown future.' }

/** All journey segments in travel order, with their country. */
export const checkpoints = journey.flatMap((leg) => leg.segments.map((segment) => ({ ...segment, country: leg.country })))

/**
 * Lines spoken in the game (with Sound on), each shown as a caption while it plays. The files are
 * `src/assets/speech/<key>.mp3`; each stop's own line is its `speech`. The car line names no car (rule 5 exception).
 */
export const speech = {
  intro:
    "Hi, I'm Nicolae, a senior frontend engineer in Brussels. This road is my career, from Moldova to Belgium. Walk along it, step into any building to read about that stop, or ask my AI assistant anything at the kiosk.",
  car: 'Want to go faster? Press E to hop in, and E again to get out and walk.',
  kiosk: "This is my AI assistant. Ask it anything about my work: my experience, my skills, or what I'm doing now. Press E to start.",
}

export const jobById = (id: string): Job | undefined => experience.find((j) => j.id === id)
/** Every role a stop stands for: its job, then any more roles at the same company (oldest first in the content). */
export const segmentJobs = (segment: JourneySegment): Job[] =>
  [segment.jobId, ...(segment.alsoJobIds ?? [])].map((id) => (id ? jobById(id) : undefined)).filter((j): j is Job => j !== undefined)
/** The technologies of a stop (its room's items), from all of its roles, each name once. */
export const segmentTech = (segment: JourneySegment): Tech[] => {
  const seen = new Set<string>()
  return segmentJobs(segment)
    .flatMap((job) => job.tech ?? [])
    .filter((t) => !seen.has(t.name) && (seen.add(t.name), true))
}

/** One thing to read in a building's room: a highlight of a job there, or a sentence of the about text at home. */
export interface SegmentNote {
  /** Whose it is: the role (several roles can share a building), or "About me". */
  title: string
  text: string
}

/** What to read in a stop's room, in order: each job's highlights, or the about text a sentence at a time. */
export const segmentNotes = (segment: JourneySegment): SegmentNote[] => {
  if (segment.kind === 'about') {
    return profile.about.split(/(?<=[.!?])\s+(?=[A-Z])/).map((text) => ({ title: 'About me', text }))
  }
  return segmentJobs(segment).flatMap((job) => job.highlights.map((text) => ({ title: job.role, text })))
}

export const educationById = (id: string): Education | undefined => education.find((e) => e.id === id)

export const projects: { name: string; description: string; url?: string }[] = []

export const contact = {
  // Stored in two parts so the address never appears whole in the page source; see EmailReveal.
  email: { user: 'girbu.kolea24', domain: 'gmail.com' },
  linkedin: 'https://www.linkedin.com/in/nicolae-girbu/',
  github: 'https://github.com/GirbuNicolae',
}

/** The site itself: where it lives (for link previews, which need absolute URLs) and how search and shares describe it. */
export const site = {
  /** GitHub Pages address, ending with a slash. */
  url: 'https://girbunicolae.github.io/about-me/',
  title: `${profile.name}: About me`,
  description: `${profile.name}, ${profile.shortHeadline}. Career, CV and contact, plus a 3D road trip through my career from Moldova to Belgium.`,
  /** The link-preview image (made by npm run og) and its text alternative. */
  image: { src: 'og-image.png', width: 1200, height: 630, alt: `${profile.name}: ${profile.shortHeadline}` },
}

/** Pre-written answers for the chat preview (used until the AI backend exists). Facts only from the profile. */
export const chatFaq: { question: string; answer: string; keywords: string[] }[] = [
  {
    question: 'What does Nicolae do?',
    keywords: ['job', 'role', 'work', 'works', 'who', 'position', 'currently', 'title'],
    answer:
      'Nicolae is a Senior Frontend Engineer working with React and TypeScript, and the co-founder of Impact Academies Bruxelles, an IT school for kids in Brussels.',
  },
  {
    question: 'How much experience does he have?',
    keywords: ['experience', 'years', 'senior', 'long', 'career'],
    answer:
      'About 10 years of building and shipping web products: Drupal and Vue.js first, then senior React and TypeScript work and technical leadership.',
  },
  {
    question: 'What is his tech stack?',
    keywords: ['stack', 'tech', 'technologies', 'skills', 'react', 'typescript', 'languages', 'tools', 'frameworks', 'graphql', 'vue'],
    answer:
      'React, TypeScript and GraphQL day to day, with Jest and React Testing Library for tests. Earlier work used Vue.js, Nuxt and Drupal. He also works with Claude Code, Cursor, MCPs and subagents.',
  },
  {
    question: 'Has he led teams?',
    keywords: ['lead', 'led', 'leader', 'leadership', 'team', 'teams', 'manage', 'managed', 'manager', 'mentor'],
    answer:
      'Yes. At Amdaris he led a 4-person frontend group in a cross-functional team of up to 12: estimations, delivery, daily priorities, final code review, and standing in for the project manager. At Impact Academies he hires and manages three teachers.',
  },
  {
    question: 'What has he done with AI?',
    keywords: ['ai', 'claude', 'agentic', 'agents', 'llm', 'cursor', 'mcp', 'automation'],
    answer:
      "He moved from AI-assisted coding to agentic engineering: custom Claude Code skills, managing subagents and context, and a package for his company's internal AI tool that takes a Jira ticket all the way to a pull request.",
  },
  {
    question: 'Where is he based?',
    keywords: ['where', 'based', 'live', 'location', 'located', 'city', 'country', 'brussels', 'belgium', 'relocate', 'remote'],
    answer: 'Brussels, Belgium. Before that he worked in Timișoara, Romania, and Chișinău, Moldova.',
  },
  {
    question: 'What kind of products has he built?',
    keywords: ['products', 'built', 'build', 'projects', 'clients', 'industries', 'portfolio', 'shipped'],
    answer:
      'Enterprise data products for banks and regulated companies (Collibra Data Marketplace), a recruitment CRM rolled out to offices in 31 countries (Amdaris), live casino games (Jivy Group) and e-commerce (planeo).',
  },
  {
    question: 'How can I contact him?',
    keywords: ['contact', 'email', 'reach', 'hire', 'linkedin', 'phone', 'message', 'touch'],
    answer: 'Open the CV page and select "Show email", or reach him on LinkedIn.',
  },
]

/** The preview chat's answer when no pre-written answer matches: it never guesses. */
export const chatFallback =
  "I only have a few pre-written answers in this preview, so I can't answer that one. Try one of the suggested questions, or read the CV for the full story."
