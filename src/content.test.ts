import { describe, expect, it } from 'vitest'
import { chatFaq, checkpoints, contact, educationById, experience, journey, vehicles } from './content.ts'

const jobIds = new Set(experience.map((j) => j.id))

describe('content.ts', () => {
  it('has unique job ids and valid date ranges', () => {
    expect(jobIds.size).toBe(experience.length)
    for (const job of experience) {
      expect(job.start).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/)
      if (job.end) {
        expect(job.end).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/)
        expect(job.end >= job.start, `${job.id}: end before start`).toBe(true)
      }
    }
  })

  it('lists experience newest first', () => {
    // Ordered by end date, current roles first (LinkedIn's order; IT School overlaps Amdaris).
    const ends = experience.map((j) => j.end ?? '9999-12')
    expect(ends).toEqual([...ends].sort().reverse())
  })

  it('journey points only at existing jobs and vehicles', () => {
    for (const leg of journey) {
      for (const seg of leg.segments) {
        if (seg.jobId) expect(jobIds.has(seg.jobId), seg.jobId).toBe(true)
        if (seg.kind === 'education') expect(educationById(seg.educationId ?? ''), seg.id).toBeDefined()
        expect(vehicles[seg.vehicle], seg.vehicle).toBeDefined()
        if (seg.from) expect(seg.from).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/)
        expect(['home', 'office', 'studio', 'school', 'college', 'university', 'post'], seg.id).toContain(seg.building.kind)
        if (seg.building.glass) expect(seg.building.kind, seg.id).toBe('office')
      }
    }
  })

  it('gives every checkpoint a unique id and the right kind', () => {
    const ids = checkpoints.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const c of checkpoints) {
      expect(c.kind === 'job', c.id).toBe(Boolean(c.jobId))
    }
    expect(checkpoints.map((c) => c.kind).slice(0, 2)).toEqual(['about', 'education'])
    expect(checkpoints[checkpoints.length - 1].kind).toBe('contact')
  })

  it('travels Moldova → Romania → Belgium, with each job in its own country', () => {
    expect(journey.map((l) => l.country)).toEqual(['Moldova', 'Romania', 'Belgium'])
    for (const leg of journey) {
      for (const seg of leg.segments) {
        if (seg.jobId) expect(experience.find((j) => j.id === seg.jobId)!.country).toBe(leg.country)
      }
    }
  })

  it('never goes back in time when the car changes', () => {
    const froms = journey.flatMap((l) => l.segments).flatMap((s) => (s.from ? [s.from] : []))
    expect(froms).toEqual([...froms].sort())
  })

  it('ends the trip at the current job, driving the current car', () => {
    const withJob = journey.flatMap((l) => l.segments).filter((s) => s.jobId)
    const last = withJob[withJob.length - 1]
    expect(experience.find((j) => j.id === last.jobId)!.end).toBeUndefined()
    expect(last.vehicle).toBe('tucson-2021')
  })

  it('does not store the email as one string', () => {
    expect(JSON.stringify(contact)).not.toContain('@')
  })

  it('has chat answers for the preview', () => {
    expect(chatFaq.length).toBeGreaterThanOrEqual(6)
    for (const { question, answer } of chatFaq) {
      expect(question.trim()).not.toBe('')
      expect(answer.trim()).not.toBe('')
    }
  })
})
