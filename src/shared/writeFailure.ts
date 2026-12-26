// Unavailable: certainly not saved. Uncertain: perhaps saved, so never invite the user to simply send again
export type WriteFailure = 'invalid' | 'not-found' | 'unavailable' | 'uncertain'
