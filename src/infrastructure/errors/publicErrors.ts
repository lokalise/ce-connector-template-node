import { definePublicError, ErrorType, PublicError } from '@lokalise/errors'
import { z } from 'zod/v4'

export type CommonErrorParams = {
  message: string
  // biome-ignore lint/suspicious/noExplicitAny: this is intentionally loose
  details?: Record<string, any>
}

export type OptionalMessageErrorParams = {
  message?: string
  // biome-ignore lint/suspicious/noExplicitAny: this is intentionally loose
  details?: Record<string, any>
}

const errorDetailsSchema = z.looseObject({})

const connectorNameDetailsSchema = z.object({ connectorName: z.string() })

export const entityNotFoundErrorDefinition = definePublicError({
  code: 'ENTITY_NOT_FOUND',
  type: ErrorType.NOT_FOUND,
  detailsSchema: errorDetailsSchema,
})

export class EntityNotFoundError extends PublicError.from(entityNotFoundErrorDefinition) {
  constructor(params: CommonErrorParams) {
    super({
      message: params.message,
      details: params.details ?? {},
    })
  }
}

export const couldNotRetrieveCacheItemsErrorDefinition = definePublicError({
  code: 'COULD_NOT_RETRIEVE_CACHE_ITEMS',
  type: ErrorType.PERMISSION_DENIED,
  detailsSchema: errorDetailsSchema,
})

export class CouldNotRetrieveCacheItemsError extends PublicError.from(
  couldNotRetrieveCacheItemsErrorDefinition,
) {
  constructor(details?: Record<string, unknown>) {
    super({
      message: 'Could not retrieve cache items',
      details: details ?? {},
    })
  }
}

export const emptyTokenErrorDefinition = definePublicError({
  code: 'EMPTY_TOKEN',
  type: ErrorType.UNAUTHENTICATED,
  detailsSchema: errorDetailsSchema,
})

export class EmptyTokenError extends PublicError.from(emptyTokenErrorDefinition) {
  constructor(params: OptionalMessageErrorParams = {}) {
    super({
      message: params.message ?? 'Empty token',
      details: params.details ?? {},
    })
  }
}

export const thirdPartyAuthenticationErrorDefinition = definePublicError({
  code: 'AUTH_ERROR',
  type: ErrorType.PERMISSION_DENIED,
  detailsSchema: errorDetailsSchema,
})

export class ThirdPartyAuthenticationError extends PublicError.from(
  thirdPartyAuthenticationErrorDefinition,
) {
  constructor(params: OptionalMessageErrorParams = {}) {
    super({
      message: params.message ?? 'Authentication to third party service failed',
      details: params.details ?? {},
    })
  }
}

export const oAuthNotSupportedErrorDefinition = definePublicError({
  code: 'OAUTH_AUTH_NOT_SUPPORTED',
  type: ErrorType.BAD_REQUEST,
  detailsSchema: connectorNameDetailsSchema,
})

export class OAuthNotSupportedError extends PublicError.from(oAuthNotSupportedErrorDefinition) {
  constructor(connectorName: string) {
    super({
      message: 'OAUTH auth not supported by connector',
      details: {
        connectorName,
      },
    })
  }
}

export const apiTokenNotSupportedErrorDefinition = definePublicError({
  code: 'API_TOKEN_AUTH_NOT_SUPPORTED',
  type: ErrorType.BAD_REQUEST,
  detailsSchema: connectorNameDetailsSchema,
})

export class ApiTokenNotSupportedError extends PublicError.from(
  apiTokenNotSupportedErrorDefinition,
) {
  constructor(connectorName: string) {
    super({
      message: 'API token auth not supported by connector',
      details: {
        connectorName,
      },
    })
  }
}
