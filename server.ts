import { createServer } from 'node:http'
import { report } from './report.ts'

const snapshot = report(process.argv[2] ?? 'requests.ndjson')
const port = Number(process.argv[3] ?? '8787')
createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  if (req.method === 'GET' && req.url === '/report') {
    res.end(snapshot)
  } else {
    res.statusCode = 404
    res.end('{"error":"not found"}')
  }
}).listen(port, '127.0.0.1')
