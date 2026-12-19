import { readFileSync } from 'node:fs'

export function report(path: string): string {
  let requests = 0
  let failures = 0
  let slow = 0
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!line.trim()) continue
    const row: { status: number, ms: number } = JSON.parse(line)
    if (!Number.isInteger(row.status) || row.status < 100 || row.status > 599 ||
        !Number.isFinite(row.ms) || row.ms < 0) throw new Error('Invalid request record')
    requests++
    if (row.status >= 500) failures++
    if (row.ms >= 500) slow++
  }
  return JSON.stringify({ requests, failures, slow })
}
