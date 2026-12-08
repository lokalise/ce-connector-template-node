import type http from 'node:http'

import { diContainer, fastifyAwilixPlugin } from '@fastify/awilix'
import fastifySwagger from '@fastify/swagger'
import {
  commonHealthcheckPlugin,
  createErrorHandler,
  getRequestIdFastifyAppConfig,
  metricsPlugin,
} from '@lokalise/fastify-extras'
import { resolveLogger } from '@lokalise/observability'
import scalarFastifyApiReference from '@scalar/fastify-api-reference'
import type { AwilixContainer } from 'awilix'
import type { FastifyBaseLogger } from 'fastify'
import fastify from 'fastify'
import fastifyGracefulShutdown from 'fastify-graceful-shutdown'
import {
  createJsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod'
import { type DependencyInjectionOptions, DIContext, type NestedPartial } from 'opinionated-machine'
import type {
  CommonDependencies,
  DependencyOverrides,
  ExternalDependencies,
} from './infrastructure/CommonModule.ts'
import { type Config, getConfig, nodeEnv } from './infrastructure/config.ts'
import { dummyHealthCheck, runAllHealthchecks } from './infrastructure/healthchecks.ts'
import { ALL_MODULES } from './modules.ts'

const GRACEFUL_SHUTDOWN_TIMEOUT_IN_MSECS = 10000

export type ConfigOverrides = DependencyInjectionOptions & {
  diContainer?: AwilixContainer
  healthchecksEnabled?: boolean
  monitoringEnabled?: boolean
} & NestedPartial<Config>

declare module 'fastify' {
  interface FastifyRequest {
    authConfig: Record<string, unknown>
    integrationConfig: Record<string, unknown>
  }
}

export async function getApp(
  configOverrides: ConfigOverrides = {},
  dependencyOverrides: DependencyOverrides = {},
) {
  const config = getConfig()
  const appConfig = config.app
  const logger = resolveLogger(appConfig)
  const enableRequestLogging = ['debug', 'trace'].includes(appConfig.logLevel)

  const app = fastify<http.Server, http.IncomingMessage, http.ServerResponse, FastifyBaseLogger>({
    ...getRequestIdFastifyAppConfig(),
    loggerInstance: logger,
    disableRequestLogging: !enableRequestLogging,
  })
  app.decorateRequest('authConfig')
  app.decorateRequest('integrationConfig')

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  await app.register(fastifySwagger, {
    transform: createJsonSchemaTransform({
      skipList: [
        '/documentation/',
        '/documentation/initOAuth',
        '/documentation/uiConfig',
        '/documentation/yaml',
        '/documentation/*',
        '/documentation/static/*',
        '*',
      ],
    }),
    openapi: {
      info: {
        title: 'Template Connector',
        description: 'Template connector for Lokalise Content Exchange',
        version: appConfig.appVersion,
      },
      servers: [
        {
          url: `http://${
            appConfig.bindAddress === '0.0.0.0' ? 'localhost' : appConfig.bindAddress
          }:${appConfig.port}`,
          description: 'Local development server',
        },
      ],
    },
  })

  if (appConfig.appEnv === 'development') {
    await app.register(scalarFastifyApiReference, {
      routePrefix: '/documentation',
    })
  }

  await app.register(fastifyAwilixPlugin, { disposeOnClose: true })

  if (configOverrides.healthchecksEnabled !== false) {
    await app.register(commonHealthcheckPlugin, {
      healthChecks: [
        {
          name: 'dummy',
          isMandatory: true,
          checker: dummyHealthCheck,
        },
      ],
      responsePayload: {
        version: appConfig.appVersion,
        gitCommitSha: appConfig.gitCommitSha,
      },
    })
  }

  // Vendor-specific plugins
  if (configOverrides.monitoringEnabled) {
    await app.register(metricsPlugin, {
      bindAddress: appConfig.bindAddress,
      errorObjectResolver: (err, correlationId) => ({ err, 'x-request-id': correlationId }),
      logger,
      disablePrometheusRequestLogging: true,
    })
  }

  if (nodeEnv.isProduction) {
    await app.register(fastifyGracefulShutdown, {
      resetHandlersOnInit: true,
      timeout: GRACEFUL_SHUTDOWN_TIMEOUT_IN_MSECS,
    })
  }
  const diContext = new DIContext<CommonDependencies, Config, ExternalDependencies>(
    diContainer,
    /**
     * Running consumers and jobs introduces additional overhead and fragility when running tests,
     * so we avoid doing that unless we intend to actually use them
     */
    {
      enqueuedJobWorkersEnabled: configOverrides.enqueuedJobWorkersEnabled,
      messageQueueConsumersEnabled: configOverrides.messageQueueConsumersEnabled,
      jobQueuesEnabled: configOverrides.jobQueuesEnabled,
      periodicJobsEnabled: configOverrides.periodicJobsEnabled,
    },
    config,
  )

  const externalDependencies: ExternalDependencies = {
    app,
    logger: app.log,
  }

  diContext.registerDependencies(
    {
      modules: ALL_MODULES,
      dependencyOverrides,
      configOverrides,
    },
    externalDependencies,
  )

  const { errorReporter } = diContainer.cradle
  app.setErrorHandler(
    createErrorHandler({
      errorReporter,
    }),
  )

  app.after(() => {
    diContext.registerRoutes(app)

    // Graceful shutdown hook
    if (nodeEnv.isProduction) {
      app.gracefulShutdown(() => {
        app.log.info('Starting graceful shutdown')
      })
    }
  })

  try {
    await app.ready()
    if (!nodeEnv.isTest && configOverrides.healthchecksEnabled !== false) {
      await runAllHealthchecks(app)
    }
  } catch (err) {
    app.log.error({ err }, 'Error while initializing app: ')
    throw err
  }

  return app
}
