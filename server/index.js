import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { createDatabase } from './database.js'

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const database = createDatabase(path.join(projectDirectory, 'data', 'dashora.sqlite'))
const port = Number(process.env.PORT || 3001)
const app = createApp(database)

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`DASHORA API listening at http://127.0.0.1:${port}`)
})

function shutdown() {
  server.close(() => {
    database.close()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
