import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'

const sample = readFileSync('requests.ndjson', 'utf8').trim() + '\n'
const binary = './dist/logs'
console.log(process.version, process.platform, process.arch, statSync(binary).size, 'bytes')
for (const copies of [1, 25000]) {
  const path = 'dist/input.ndjson'
  writeFileSync(path, sample.repeat(copies))
  const expected = JSON.stringify({ requests: copies * 4, failures: copies, slow: copies * 2 }) + '\n'
  const runs = { node: [], native: [] }
  for (let round = -2; round < 20; round++) {
    for (const mode of round % 2 ? ['native', 'node'] : ['node', 'native']) {
      const [file, ...args] = mode === 'node' ? [process.execPath, 'logs.ts', path] : [binary, path]
      const start = performance.now()
      const out = execFileSync(file, args, { encoding: 'utf8' })
      const ms = performance.now() - start
      assert.equal(out, expected)
      if (round >= 0) runs[mode].push(ms)
    }
  }
  for (const [mode, values] of Object.entries(runs)) {
    values.sort((a, b) => a - b)
    const stats = [values[0], (values[9] + values[10]) / 2, values[19]]
    console.log(copies * 4, mode, 'min/median/max ms', stats.map(x => x.toFixed(2)).join(' / '))
  }
}
