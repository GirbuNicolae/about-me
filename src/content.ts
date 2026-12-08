// Single source of truth for everything personal on the site: the game, panels, timeline,
// CV page and the AI chat all read from here. Filled from content/linkedin.pdf in step 2.

export type VehicleId = 'walk' | 'polo-2010' | 'jetta-hybrid-2013' | 'megane-sw-2010' | 'ct200h-2012' | 'tucson-2021'

export interface Job {
  id: string
  company: string
  role: string
  location: string
  start: string // YYYY-MM
  end?: string // YYYY-MM, omitted = present
  highlights: string[]
}

export interface JourneySegment {
  jobId?: string
  vehicle: VehicleId
  label: string
}

export interface Leg {
  country: 'Moldova' | 'Romania'
  segments: JourneySegment[]
}

export const profile = {
  name: 'Nicolae Girbu',
  headline: 'Software engineer',
  location: '',
  about: '',
}

export const experience: Job[] = []
export const journey: Leg[] = []
export const projects: { name: string; description: string; url?: string }[] = []
export const contact = { email: '', linkedin: 'https://www.linkedin.com/in/nicolae-girbu/', github: 'https://github.com/GirbuNicolae' }
export const chatFaq: { question: string; answer: string }[] = []
