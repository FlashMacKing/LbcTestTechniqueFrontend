import { apiGetList, usesSupabase } from '@/shared/api'
import { isFilledString, isPositiveInteger } from '@/shared/validation'
import type { UserSummary } from '../domain/user'

interface UsersResult {
  users: UserSummary[]
  rejectedCount: number
}

// The API also returns each user's token: keep only the two public fields
const parseUser = (row: unknown): UserSummary | null => {
  if (typeof row !== 'object' || row === null) {
    return null
  }

  const { id, nickname }: Partial<Record<keyof UserSummary, unknown>> = row

  return isPositiveInteger(id) && isFilledString(nickname) ? { id, nickname } : null
}

export const getUsers = async (): Promise<UsersResult> => {
  const { rows, rejectedCount } = await apiGetList(usesSupabase() ? '/users?select=id,nickname&order=id' : '/users', parseUser)

  return { users: rows, rejectedCount }
}
