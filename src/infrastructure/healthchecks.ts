import type { HealthChecker } from '@lokalise/fastify-extras'
import { globalLogger } from '@lokalise/observability'
import type { Either } from '@lokalise/universal-ts-utils/either'
import type { FastifyInstance } from 'fastify'

export const dummyHealthCheck: HealthChecker = (_app): Promise<Either<Error, true>> => {
  return Promise.resolve({ result: true })
}

export async function runAllHealthchecks(_app: FastifyInstance) {
  const results = await Promise.allSettled<Promise<unknown>[]>([])
  for (const result of results) {
    if (result.status === 'rejected') {
      globalLogger.error({ err: result.reason })
    }
  }
}
