import { spawn, execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { once } from 'node:events'

const expected = '{"requests":4,"failures":1,"slow":2}'
for (const native of [false, true]) {
  const env = native ? { PATH: '/dev/null' } : process.env
  const cmd = name => native ? ['./dist/' + name] : [process.execPath, name + '.ts']
  const [cli, ...args] = cmd('logs')
  assert.equal(execFileSync(cli, [...args, 'requests.ndjson'], { env, encoding: 'utf8' }), expected + '\n')
  const [server, ...params] = cmd('server')
  const port = 20000 + Math.floor(Math.random() * 30000)
  const child = spawn(server, [...params, 'requests.ndjson', String(port)], { env, stdio: 'inherit' })
  const done = once(child, 'exit')
  try {
    const get = path => fetch('http://127.0.0.1:' + port + path, {signal: AbortSignal.timeout(2000)})
    for (let i = 0; i < 50; i++) {
      assert.equal(child.exitCode, null)
      const res = await get('/report').catch(() => null)
      if (res) {
        assert.equal(res.status, 200)
        assert.equal(await res.text(), expected)
        assert.equal((await get('/missing')).status, 404)
        console.log(server, 'CLI + HTTP OK')
        break
      }
      assert.ok(i < 49, 'server unavailable')
      await sleep(50)
    }
  } finally {
    child.kill('SIGKILL')
    await done
  }
}
