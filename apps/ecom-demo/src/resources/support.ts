/*
 * Shared vocabulary for the demo resources: the Brazilian states, the order
 * status options with their tones, and the money formatter. Prices in the
 * dataset are Brazilian reais.
 */

export const BRAZILIAN_STATES = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR',
  'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
].map((state) => ({ value: state, label: state }))

export const ORDER_STATUSES = [
  { value: 'created', label: 'Created', tone: 'neutral' },
  { value: 'approved', label: 'Approved', tone: 'info' },
  { value: 'invoiced', label: 'Invoiced', tone: 'info' },
  { value: 'processing', label: 'Processing', tone: 'warning' },
  { value: 'shipped', label: 'Shipped', tone: 'info' },
  { value: 'delivered', label: 'Delivered', tone: 'success' },
  { value: 'unavailable', label: 'Unavailable', tone: 'danger' },
  { value: 'canceled', label: 'Canceled', tone: 'danger' },
] as const

export const PAYMENT_TYPES = [
  { value: 'credit_card', label: 'Credit card', tone: 'info' },
  { value: 'boleto', label: 'Boleto', tone: 'neutral' },
  { value: 'voucher', label: 'Voucher', tone: 'warning' },
  { value: 'debit_card', label: 'Debit card', tone: 'info' },
  { value: 'not_defined', label: 'Not defined', tone: 'neutral' },
] as const

export const money = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

/** Title-cases a lowercase dataset string: "sao bernardo do campo" becomes "Sao Bernardo Do Campo". */
export function title(value: string): string {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

/** Makes a category key readable: "health_beauty" becomes "Health Beauty". */
export function prettyCategory(value: string): string {
  return title(value.replaceAll('_', ' '))
}
