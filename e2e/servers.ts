// Not 3000 and 3005, so that the tests never use the servers of a developer
export const APP_PORT = 3100
export const APP_WITHOUT_API_PORT = 3101
export const MOCK_API_PORT = 3105

export const APP_URL = `http://localhost:${APP_PORT}`
export const APP_WITHOUT_API_URL = `http://localhost:${APP_WITHOUT_API_PORT}`
export const MOCK_API_URL = `http://localhost:${MOCK_API_PORT}`
// Nothing listens there
export const UNUSED_URL = 'http://localhost:3199'
