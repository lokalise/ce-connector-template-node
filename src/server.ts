import { globalLogger, runOrExit } from '@lokalise/observability'
import { getApp } from './app.ts'
import { getConfig, nodeEnv } from './infrastructure/config.ts'

async function start() {
  globalLogger.info('Starting application...')
  const config = runOrExit(getConfig)
  const app = await getApp({
    monitoringEnabled: nodeEnv.isProduction,
  })

  try {
    await app.listen({
      host: config.app.bindAddress,
      port: config.app.port,
    })
  } catch (err) {
    app.log.error({ err })
    process.exit(1)
  }
}

void start()
