import type { itemListEntry } from '@lokalise/connector-api-contracts'
import { definePublicError, ErrorType, PublicError } from '@lokalise/errors'
import { z } from 'zod/v4'
import type { ItemListService } from '../../adapter-common/types/AdapterTypes.ts'
import type { AuthConfig, IntegrationConfig } from '../TemplateAdapter.ts'

export type ItemList = z.infer<typeof itemListEntry>[]
export type ItemListResult = {
  items: ItemList
  totalCount: number
  hasMore: boolean
  cursor: string
}

export const failedToListContentErrorDefinition = definePublicError({
  code: 'FAILED_TO_LIST_CONTENT',
  type: ErrorType.INTERNAL,
  detailsSchema: z.looseObject({}),
})

export class FailedToListContentError extends PublicError.from(
  failedToListContentErrorDefinition,
) {}

// Replace "Template" with the name of the integration
export class TemplateItemListService implements ItemListService<IntegrationConfig, AuthConfig> {
  getItemList(_config: IntegrationConfig, _auth: AuthConfig): Promise<ItemListResult> {
    // implementation

    // biome-ignore lint/correctness/noConstantCondition: to be replaced with real implementation
    if (false) {
      throw new FailedToListContentError({
        message: 'Could not list content items',
        details: {
          errors: [],
        },
      })
    }

    return Promise.resolve({
      items: [],
      totalCount: 0,
      hasMore: false,
      cursor: 'placeholder',
    })
  }
}
