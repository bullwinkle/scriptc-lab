import { readFileSync } from 'node:fs'
import prettyMs from 'pretty-ms'

type Task = { ms: number }
const path = process.argv[2] ?? 'tasks.json'
const tasks: Task[] = JSON.parse(readFileSync(path, 'utf8'))
let total = 0
for (const task of tasks) {
  if (!Number.isSafeInteger(task.ms) || task.ms < 0) {
    throw new Error('Expected non-negative integer milliseconds')
  }
  total += task.ms
}
console.log(`Tasks: ${tasks.length}, total: ${total < 1000 ? total + "ms" : prettyMs(total)}`)
