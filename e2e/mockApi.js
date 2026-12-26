// The mock API of the browser tests: same data, routes and middleware as `npm run start-server`,
// but in memory, so that a test never changes src/server/db.json
const jsonServer = require('json-server')
const seed = require('../src/server/db.json')
const conversations = require('../src/server/middleware/conversations')
const routes = require('../src/server/routes.json')

const getInitialData = () => structuredClone(seed)

const server = jsonServer.create()
const router = jsonServer.router(getInitialData())
let isRefusingWrites = false

server.db = router.db

server.post('/__test/reset', (req, res) => {
  router.db.setState(getInitialData())
  isRefusingWrites = false
  res.sendStatus(204)
})

server.post('/__test/refuse-writes', (req, res) => {
  isRefusingWrites = true
  res.sendStatus(204)
})

server.post('/__test/accept-writes', (req, res) => {
  isRefusingWrites = false
  res.sendStatus(204)
})

server.use((req, res, next) => {
  if (isRefusingWrites && req.method !== 'GET') {
    res.sendStatus(503)
    return
  }

  next()
})

server.use(jsonServer.defaults({ logger: false }))
server.use(jsonServer.rewriter(routes))
server.use(conversations)
server.use(router)

server.listen(Number(process.env.PORT))
