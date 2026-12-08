import { getItemListContract } from '@lokalise/connector-api-contracts'
import type { RouteOptions } from 'fastify'
import { AbstractApiController, buildApiRoute } from 'opinionated-machine'
import { PROTECTED_ROUTE_METADATA_MAPPER } from '../../../prehandlers/integrationConfigPrehandler.ts'
import type { Adapter } from '../../adapter-common/types/AdapterTypes.ts'
import type {
  ConnectorShellInjectableDependencies,
  SupportedConnectors,
} from '../ConnectorShellModule.ts'

type ItemListControllerContractsType = typeof ItemListController.contracts

export class ItemListController extends AbstractApiController<ItemListControllerContractsType> {
  public static contracts = {
    getItemList: getItemListContract,
  } as const
  private readonly adapters: Record<SupportedConnectors, Adapter>

  constructor(dependencies: ConnectorShellInjectableDependencies) {
    super()

    this.adapters = dependencies.adapters
  }

  private get getItemList() {
    return buildApiRoute(
      getItemListContract,
      async (req) => {
        const itemListResult = await this.adapters.template.itemListService.getItemList(
          req.integrationConfig,
          req.authConfig,
        )

        return {
          status: 200,
          body: {
            data: itemListResult.items,
            meta: {
              cursor: itemListResult.cursor,
              hasMore: itemListResult.hasMore,
              count: itemListResult.totalCount,
            },
          },
        }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  get routes(): Record<keyof ItemListControllerContractsType, RouteOptions> {
    return {
      getItemList: this.getItemList,
    }
  }
}
