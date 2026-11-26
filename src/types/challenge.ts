export interface ChallengeResponse {
  title: string
  description: string
  companyPage: string
  conditions: string[]
  requirements: string[]
  steps: string[]
  instructions: string[]
  privacyNotice: string
  exampleInput: Record<string, unknown>
}

export interface ValidationResult {
  success: boolean
  message: string
  // Field name -> what is wrong with it.
  errors?: Record<string, string>
  status?: 200 | 400 | 503
}

export interface JobChallenge {
  slug: string
  level: string
  getChallenge(): ChallengeResponse
  validateSolution(data: unknown): Promise<ValidationResult>
}
