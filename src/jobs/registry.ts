import type { JobChallenge } from '../types/challenge.js'
import { JuniorFullstackChallenge } from './junior-fullstack.js'

const jobChallenges = new Map<string, JobChallenge>()

jobChallenges.set('junior-fullstack', new JuniorFullstackChallenge())

// Closed openings: slug -> title shown to candidates. Their /apply route answers 410.
const closedJobs = new Map<string, string>([
  ['intern-junior', 'Estágio / Desenvolvedor(a) Júnior'],
])

export function getJobChallenge(slug: string): JobChallenge | undefined {
  return jobChallenges.get(slug)
}

export function getClosedJob(slug: string): string | undefined {
  return closedJobs.get(slug)
}

export function getAllJobs(): Array<{ slug: string; level: string }> {
  return Array.from(jobChallenges.values()).map(job => ({
    slug: job.slug,
    level: job.level
  }))
}
