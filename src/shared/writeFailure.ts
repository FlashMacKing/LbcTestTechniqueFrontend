// Unavailable: certainly not saved. Uncertain: perhaps saved, so never invite the user to simply send again
// Other user: since the page was opened, someone else was chosen in another tab, or the choice expired
export type WriteFailure = 'invalid' | 'not-found' | 'other-user' | 'unavailable' | 'uncertain'
