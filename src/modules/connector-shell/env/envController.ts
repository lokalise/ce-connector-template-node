import { getEnvContract } from '@lokalise/connector-api-contracts'
import type { RouteOptions } from 'fastify'
import { AbstractApiController, buildApiRoute } from 'opinionated-machine'
import { PROTECTED_ROUTE_METADATA_MAPPER } from '../../../prehandlers/integrationConfigPrehandler.ts'
import type { Adapter } from '../../adapter-common/types/AdapterTypes.ts'
import type {
  ConnectorShellInjectableDependencies,
  SupportedConnectors,
} from '../ConnectorShellModule.ts'

type EnvControllerContractsType = typeof EnvController.contracts

export class EnvController extends AbstractApiController<EnvControllerContractsType> {
  public static contracts = {
    getEnv: getEnvContract,
  } as const

  private readonly adapters: Record<SupportedConnectors, Adapter>

  constructor(dependencies: ConnectorShellInjectableDependencies) {
    super()

    this.adapters = dependencies.adapters
  }

  private get getEnv() {
    return buildApiRoute(
      getEnvContract,
      async (req) => {
        const localeData = await this.adapters.template.envService.getLocales(
          req.integrationConfig,
          req.authConfig,
        )

        const cacheItemStructure = await this.adapters.template.envService.getCacheItemStructure(
          req.integrationConfig,
          req.authConfig,
        )

        return {
          status: 200,
          body: {
            ...localeData,
            cacheItemStructure,
          },
        }
      },
      { contractMetadataToRouteMapper: PROTECTED_ROUTE_METADATA_MAPPER },
    )
  }

  get routes(): Record<keyof EnvControllerContractsType, RouteOptions> {
    return {
      getEnv: this.getEnv,
    }
  }
}
