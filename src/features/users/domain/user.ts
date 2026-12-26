export interface User {
  id: number
  nickname: string
  token: string
}

export type UserSummary = Pick<User, 'id' | 'nickname'>
