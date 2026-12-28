// What _app.tsx reads in the props of any page, for what surrounds the page
export interface AppPageProps {
  // The person whose conversations are displayed
  user?: { id: number; nickname: string }
  // Where the page receives its changes, see useLiveProps.ts
  liveUpdatesPath?: string
}
