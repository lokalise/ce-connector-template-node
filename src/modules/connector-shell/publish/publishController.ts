import { postPublishContract } from '@lokalise/connector-api-contracts'
import { definePublicError, ErrorType, PublicError } from '@lokalise/errors'
import type { RouteOptions } from 'fastify'
import { AbstractApiController, buildApiRoute } from 'opinionated-machine'
import { z } from 'zod/v4'
import { PROTECTED_ROUTE_METADATA_MAPPER } from '../../../prehandlers/integrationConfigPrehandler.ts'
import type { Adapter } from '../../adapter-common/types/AdapterTypes.ts'
import type {
  ConnectorShellInjectableDependencies,
  SupportedConnectors,
} from '../ConnectorShellModule.ts'

export const publishingErrorDefinition = definePublicError({
  code: 'PUBLISHING_ERROR',
  type: ErrorType.INTERNAL,
  detailsSchema: z.looseObject({}),
})

export class PublishingError extends PublicError.from(publishingErrorDefinition) {}

type PublishControllerContractsType = typeof PublishController.contracts

export class PublishController extends AbstractApiController<PublishControllerContractsType> {
  public static contracts = {
    postPublishContract: postPublishContract,
  } as const
  private readonly adapters: Record<SupportedConnectors, Adapter>

  constructor(dependencies: ConnectorShellInjectableDependencies) {
    super()

    this.adapters = dependencies.adapters
  }

  private get postPublishContent() {
    return buildApiRoute(
      postPublishContract,
      async (req) => {
        const publishResult = await this.adapters.template.publishService.publishContent(
          req.integrationConfig,
          req.authConfig,
          req.body.items,
          req.body.defaultLocale,
        )

        if (publishResult.error) {
          throw new PublishingError({
            message: 'Could not publish content',
            details: {
              erroredItemIdentifiers: publishResult.error,
            },
          })
        }

        return {
          status: 200,
          body: {
            statusCode: 200,
            message: 'Content successfully updated',
          },
        }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  get routes(): Record<keyof PublishControllerContractsType, RouteOptions> {
    return {
      postPublishContract: this.postPublishContent,
    }
  }
}
