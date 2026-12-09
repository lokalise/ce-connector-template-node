import { postTranslateContract } from '@lokalise/connector-api-contracts'
import type { RouteOptions } from 'fastify'
import { AbstractApiController, buildApiRoute } from 'opinionated-machine'
import { PROTECTED_ROUTE_METADATA_MAPPER } from '../../../prehandlers/integrationConfigPrehandler.ts'
import type { Adapter } from '../../adapter-common/types/AdapterTypes.ts'
import type {
  ConnectorShellInjectableDependencies,
  SupportedConnectors,
} from '../ConnectorShellModule.ts'

type TranslateControllerContractsType = typeof TranslateController.contracts

export class TranslateController extends AbstractApiController<TranslateControllerContractsType> {
  public static contracts = {
    postTranslate: postTranslateContract,
  } as const
  private readonly adapters: Record<SupportedConnectors, Adapter>

  constructor(dependencies: ConnectorShellInjectableDependencies) {
    super()

    this.adapters = dependencies.adapters
  }

  private get postTranslate() {
    return buildApiRoute(
      postTranslateContract,
      async (req) => {
        const items = await this.adapters.template.translateService.getContent(
          req.integrationConfig,
          req.authConfig,
          req.body.locales,
          req.body.items,
          req.body.defaultLocale,
        )

        return { status: 200, body: { items } }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  get routes(): Record<keyof TranslateControllerContractsType, RouteOptions> {
    return {
      postTranslate: this.postTranslate,
    }
  }
}
