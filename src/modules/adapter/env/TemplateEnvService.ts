import type { EnvLocaleDefinition } from '@lokalise/connector-api-contracts'
import { definePublicError, ErrorType, PublicError } from '@lokalise/errors'
import type { EnvService } from '../../adapter-common/types/AdapterTypes.ts'
import type { AuthConfig, IntegrationConfig } from '../TemplateAdapter.ts'

export const localeRetrievalErrorDefinition = definePublicError({
  code: 'LOCALE_RETRIEVAL_ERROR',
  type: ErrorType.PERMISSION_DENIED,
})

export class LocaleRetrievalError extends PublicError.from(localeRetrievalErrorDefinition) {}

// Replace "Template" with the name of the integration
export class TemplateEnvService implements EnvService<IntegrationConfig, AuthConfig> {
  getLocales(_config: IntegrationConfig, _auth: AuthConfig): Promise<EnvLocaleDefinition> {
    // biome-ignore lint/correctness/noConstantCondition: to be replaced with real implementation
    if (false) {
      throw new LocaleRetrievalError({
        message: 'Could not retrieve locales from 3rd party.',
      })
    }

    //TODO: implementation
    return Promise.resolve({
      defaultLocale: 'en',
      locales: [
        {
          code: 'en',
          name: 'English',
        },
      ],
    })
  }

  getCacheItemStructure(
    _config: IntegrationConfig,
    _auth: AuthConfig,
  ): Promise<Record<string, string>> {
    //TODO: implementation
    return Promise.resolve({ foo: 'bar' })
  }
}
