import type {
  ErrorResponse,
  Manifest,
  RefreshResponse,
  SuccessResponse,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }

export const BACKLIT_MEDIA_TYPE = 'application/vnd.backlit+json'

export const successResponse = {
  backlit: packageJson.version,
  type: 'success',
  status: 200,
} satisfies SuccessResponse

export const refreshResponse = {
  backlit: packageJson.version,
  type: 'refresh',
  status: 200,
} satisfies RefreshResponse

export const errorResponse = {
  backlit: packageJson.version,
  type: 'error',
  status: 500,
} satisfies ErrorResponse

export const appManifest = {
  backlit: packageJson.version,
  title: 'App',
  home: { resource: 'invoices', view: 'index' },
  navigation: [],
} satisfies Manifest
