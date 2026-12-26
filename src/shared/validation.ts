// Largest timestamp, in seconds, that a JavaScript Date can represent
const MAX_TIMESTAMP = 8.64e12

export const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0

export const isFilledString = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

export const isTimestamp = (value: unknown): value is number => isPositiveInteger(value) && value <= MAX_TIMESTAMP
