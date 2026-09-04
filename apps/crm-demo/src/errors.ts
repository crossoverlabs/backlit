import { createError } from '@poppinss/exception'

/** Thrown when a record an operation needs does not exist. Args: the record kind, then its id. */
export const E_NOT_FOUND = createError<[kind: string, id: string]>(
  'No %s with id "%s".',
  'E_NOT_FOUND',
  404
)

/** Thrown when a domain enum is asked for a value it does not have. */
export const E_UNKNOWN_ENUM_VALUE = createError<[name: string, value: string]>(
  'Enum "%s" has no value "%s".',
  'E_UNKNOWN_ENUM_VALUE'
)

/** Thrown when a lead that already became a deal is converted again. */
export const E_LEAD_ALREADY_CONVERTED = createError<[reference: string]>(
  'This lead was already converted to deal %s.',
  'E_LEAD_ALREADY_CONVERTED',
  422
)

/** Thrown when a contact already has an open deal on the property. */
export const E_OPEN_DEAL_EXISTS = createError<[reference: string]>(
  'This contact already has open deal %s on this property.',
  'E_OPEN_DEAL_EXISTS',
  422
)

/** Thrown when a property is not in a state that accepts the operation. */
export const E_PROPERTY_NOT_AVAILABLE = createError<[status: string]>(
  'This property is %s. The operation needs an active listing.',
  'E_PROPERTY_NOT_AVAILABLE',
  422
)

/** Thrown when a draft is published with required data missing. Args: the problems as one sentence. */
export const E_PROPERTY_NOT_PUBLISHABLE = createError<[problems: string]>(
  'The listing cannot be published: %s',
  'E_PROPERTY_NOT_PUBLISHABLE',
  422
)

/** Thrown when a deal stage change breaks the pipeline rules. */
export const E_INVALID_STAGE_CHANGE = createError<[reason: string]>(
  '%s',
  'E_INVALID_STAGE_CHANGE',
  422
)

/** Thrown when an offer that is no longer open receives a response. */
export const E_OFFER_NOT_OPEN = createError<[status: string]>(
  'This offer is already %s.',
  'E_OFFER_NOT_OPEN',
  422
)

/** Thrown when an agent already has a viewing in the requested slot. */
export const E_VIEWING_CONFLICT = createError<[agent: string, time: string]>(
  '%s already has a viewing at %s.',
  'E_VIEWING_CONFLICT',
  422
)

/** Thrown when a viewing that is not scheduled is completed, cancelled, or moved. */
export const E_VIEWING_NOT_SCHEDULED = createError<[status: string]>(
  'This viewing is already %s.',
  'E_VIEWING_NOT_SCHEDULED',
  422
)
