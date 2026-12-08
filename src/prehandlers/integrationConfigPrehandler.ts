import { definePublicError, ErrorType, PublicError } from '@lokalise/errors'
import type { ApiContractMetadataToRouteMapper } from '@lokalise/fastify-api-contracts'
import type { FastifyReply, FastifyRequest, HookHandlerDoneFunction } from 'fastify'
import { decodeBase64 } from '../utils/base64Utils.ts'

export const configHeader400ErrorDefinition = definePublicError({
  code: '400',
  type: ErrorType.INTERNAL,
})

export class ConfigHeader400Error extends PublicError.from(configHeader400ErrorDefinition) {}

export const configHeader401ErrorDefinition = definePublicError({
  code: '401',
  type: ErrorType.INTERNAL,
})

export class ConfigHeader401Error extends PublicError.from(configHeader401ErrorDefinition) {}

export const PROTECTED_ROUTE_METADATA_MAPPER = (() => {
  return {
    preHandler: createIntegrationConfigPrehandler(),
  }
}) satisfies ApiContractMetadataToRouteMapper

export function createIntegrationConfigPrehandler() {
  return (req: FastifyRequest, _res: FastifyReply, done: HookHandlerDoneFunction) => {
    // Integration configuration
    const integrationConfigHeaderData = req.headers['ce-config']
    if (Array.isArray(integrationConfigHeaderData)) {
      return done(
        new ConfigHeader400Error({
          message: 'Configuration data must not be an array',
        }),
      )
    }
    if (integrationConfigHeaderData) {
      const integrationConfigDecoded = decodeBase64(integrationConfigHeaderData)
      if (!integrationConfigDecoded) {
        return done(
          new ConfigHeader401Error({
            message: 'Invalid configuration data provided',
          }),
        )
      }
      req.integrationConfig = integrationConfigDecoded
    }

    // Auth configuration
    const authConfigHeaderData = req.headers['ce-auth']
    if (!authConfigHeaderData) {
      return done(
        new ConfigHeader401Error({
          message: 'Authorization data not provided',
        }),
      )
    }
    if (Array.isArray(authConfigHeaderData)) {
      return done(
        new ConfigHeader400Error({
          message: 'Authorization data must not be an array',
        }),
      )
    }

    const authConfigDecoded = decodeBase64(authConfigHeaderData)
    if (!authConfigDecoded) {
      return done(
        new ConfigHeader400Error({
          message: 'Invalid authorization data provided',
        }),
      )
    }

    req.authConfig = authConfigDecoded

    return done()
  }
}
