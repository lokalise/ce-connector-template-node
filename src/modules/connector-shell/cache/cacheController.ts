import { getCacheContract, postCacheItemsContract } from '@lokalise/connector-api-contracts'
import type { RouteOptions } from 'fastify'
import { AbstractApiController, buildApiRoute } from 'opinionated-machine'
import { PROTECTED_ROUTE_METADATA_MAPPER } from '../../../prehandlers/integrationConfigPrehandler.ts'
import type { Adapter } from '../../adapter-common/types/AdapterTypes.ts'
import type {
  ConnectorShellInjectableDependencies,
  SupportedConnectors,
} from '../ConnectorShellModule.ts'

type CacheControllerContractsType = typeof CacheController.contracts

export class CacheController extends AbstractApiController<CacheControllerContractsType> {
  public static contracts = {
    getCache: getCacheContract,
    postCacheItems: postCacheItemsContract,
  } as const

  private readonly adapters: Record<SupportedConnectors, Adapter>

  constructor(dependencies: ConnectorShellInjectableDependencies) {
    super()

    this.adapters = dependencies.adapters
  }

  private get getCache() {
    return buildApiRoute(
      getCacheContract,
      async (req) => {
        const items = await this.adapters.template.cacheService.listItems(
          req.integrationConfig,
          req.authConfig,
        )

        return {
          status: 200,
          body: {
            items,
          },
        }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  private get getCacheItems() {
    return buildApiRoute(
      postCacheItemsContract,
      async (req) => {
        const items = await this.adapters.template.cacheService.getItems(
          req.integrationConfig,
          req.authConfig,
          req.body.items ?? [],
        )

        return {
          status: 200,
          body: {
            items,
          },
        }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  get routes(): Record<keyof CacheControllerContractsType, RouteOptions> {
    return {
      getCache: this.getCache,
      postCacheItems: this.getCacheItems,
    }
  }
}
