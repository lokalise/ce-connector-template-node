import {
  postAuthContract,
  postAuthRefreshContract,
  postAuthResponseContract,
} from '@lokalise/connector-api-contracts'
import { InternalError } from '@lokalise/errors'
import type { RouteOptions } from 'fastify'
import { AbstractApiController, buildApiRoute } from 'opinionated-machine'
import {
  ApiTokenNotSupportedError,
  OAuthNotSupportedError,
} from '../../../infrastructure/errors/publicErrors.ts'
import { PROTECTED_ROUTE_METADATA_MAPPER } from '../../../prehandlers/integrationConfigPrehandler.ts'
import type { Adapter } from '../../adapter-common/types/AdapterTypes.ts'
import type {
  ConnectorShellInjectableDependencies,
  SupportedConnectors,
} from '../ConnectorShellModule.ts'

type AuthControllerContractsType = typeof AuthController.contracts

export class AuthController extends AbstractApiController<AuthControllerContractsType> {
  public static contracts = {
    postAuth: postAuthContract,
    postAuthRefresh: postAuthRefreshContract,
    postAuthResponse: postAuthResponseContract,
  } as const

  private readonly adapters: Record<SupportedConnectors, Adapter>

  constructor(dependencies: ConnectorShellInjectableDependencies) {
    super()

    this.adapters = dependencies.adapters
  }

  private get postAuth() {
    return buildApiRoute(postAuthContract, async (req) => {
      if (this.adapters.template.authServiceAPIKey) {
        const authConfig = await this.adapters.template.authServiceAPIKey.validate(
          req.integrationConfig,
        )
        return { status: 200, body: authConfig }
      }

      if (this.adapters.template.authServiceOAuth) {
        const authorizationUrl =
          await this.adapters.template.authServiceOAuth.generateAuthorizationUrl(
            req.integrationConfig,
          )
        return {
          status: 200,
          body: {
            url: authorizationUrl,
          },
        }
      }

      throw InternalError.create({
        message: 'No auth service defined for connector',
        code: 'NO_AUTH_SERVICE_DEFINED',
        details: {
          connectorName: this.adapters.template.getConnectorName(),
        },
      })
    })
  }

  private get postAuthRefresh() {
    return buildApiRoute(
      postAuthRefreshContract,
      async (req) => {
        const resolvedAuthService = this.adapters.template.authServiceAPIKey
        if (!resolvedAuthService) {
          throw new ApiTokenNotSupportedError(this.adapters.template.getConnectorName())
        }
        const authConfig = await resolvedAuthService.refresh(req.integrationConfig, req.authConfig)

        return { status: 200, body: authConfig }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  private get postAuthResponse() {
    return buildApiRoute(postAuthResponseContract, async (req) => {
      const resolvedAuthService = this.adapters.template.authServiceOAuth
      if (!resolvedAuthService) {
        throw new OAuthNotSupportedError(this.adapters.template.getConnectorName())
      }

      const credentials = await resolvedAuthService.getAuthCredentials(req.body)

      return { status: 200, body: credentials }
    })
  }

  get routes(): Record<keyof AuthControllerContractsType, RouteOptions> {
    return {
      postAuth: this.postAuth,
      postAuthRefresh: this.postAuthRefresh,
      postAuthResponse: this.postAuthResponse,
    }
  }
}
