# ScriptC on macOS arm64

This CLI uses `node:fs` to read an array of tasks from a JSON file, count the tasks, and sum their durations. The `ms` field must be a non-negative integer number of milliseconds. Use inputs whose total fits within JavaScript's safe integer range. If no argument is supplied, the program reads `tasks.json` in the current directory.

Tested on macOS 27.2.1 arm64, Node 24.24.0, npm 11.21.3, ScriptC 0.6.0, and pretty-ms 9.2.0. See the [ScriptC documentation](https://github.com/vercel-labs/scriptc#readme). The compiler is installed locally. Versions are pinned in `package.json` and `package-lock.json`.

## Reproduce from the project root

```sh
nvm use  # if you use nvm; otherwise select Node 24.24.0
npm ci
npm test
node summary.ts tasks.json
PATH=/dev/null ./dist/summary tasks.json
file dist/summary
otool -L dist/summary
npm run coverage
```

The `npm test` command builds all three programs via `npm run build`. The `check.sh` script then uses `cmp` to compare stdout byte-for-byte against the expected result and between the two runs. The native process receives `PATH=/dev/null`. The results matched for all three inputs.

| Input | Output |
| --- | --- |
| tasks.json | Tasks: 3, total: 1m 5s |
| [] | Tasks: 0, total: 0ms |
| [{"ms":250}] | Tasks: 1, total: 250ms |

The `file` command identified a Mach-O 64-bit executable arm64. The output of `otool -L` listed only `/usr/lib/libSystem.B.dylib`. Running the binary on a different machine without Node installed has not been tested.

## When a successful build is not enough

The coverage report showed that 89 out of 90 instructions were statically compiled (98%, as reported by the compiler). This is the compiler's estimated instruction coverage. In `pretty-ms/index.js:116`, the call to `Number.parseFloat` receives the type `number | string`. ScriptC defers the SC2012 error until that branch is executed.

```sh
mkdir -p dist
node probe.ts
./node_modules/.bin/scriptc build probe.ts -o dist/probe
PATH=/dev/null ./dist/probe
```

Node prints `250ms`. The build succeeds with a warning, but `dist/probe` then exits with code 1 and SC2012. The original CLI also failed on an empty array. The CLI now appends the `ms` suffix itself when the total is below 1,000 ms and calls pretty-ms for durations of one second or more. The build warning remains.

## Log analysis and a local HTTP service

Each line of `requests.ndjson` contains an HTTP status code and a request duration in milliseconds. The examples read the entire file into memory and skip blank lines, so this approach is suitable for small exports. The `failures` counter includes HTTP 5xx responses; `slow` counts requests taking 500 ms or longer. One request may count toward both.

After running `npm run build` from the project root, run the following commands:

```sh
node logs.ts requests.ndjson
./dist/logs requests.ndjson
./dist/server requests.ndjson 8787
```

In another terminal, run `curl -i http://127.0.0.1:8787/report`. Both CLI implementations and GET /report return the same JSON.

```json
{"requests":4,"failures":1,"slow":2}
```

The service, based on `node:http`, builds a snapshot at startup. To refresh it, stop the process with Ctrl+C and start it again. To run it under Node, use `node server.ts requests.ndjson 8787`. The `verify.mjs` check in `npm test` starts both versions, compares their responses, verifies that /report returns HTTP 200 and /missing returns HTTP 404, and stops the processes. The native server and CLI run with `PATH=/dev/null`.

## Benchmarks on Apple M1

Run `npm run bench` after `npm ci`. The versions are listed above. The size of `dist/logs`, measured with `statSync`, is 467,256 bytes. Times in milliseconds are shown in minimum / median / maximum order.

| Input | Node 24.24.0 | ScriptC 0.6.0 |
| --- | ---: | ---: |
| 4 lines, CLI startup | 55.64 / 57.41 / 60.45 | 2.08 / 2.63 / 3.32 |
| 100,000 lines, file processing | 81.31 / 83.32 / 85.01 | 10.70 / 11.08 / 11.63 |

The `bench.mjs` script repeats four synthetic records either once or 25,000 times. For each input, each implementation gets two warm-up runs and 20 measured runs, alternating their order. Each run starts a new process; the operating system's file cache is not cleared. The parent process uses `performance.now` to measure the entire `execFileSync` call from launch to completion, including file reading, `JSON.parse`, counting, and receiving stdout. Compilation, data generation, and output validation are outside the timed interval. Each response is checked against the expected result.

Node runs the original `logs.ts` file directly, including TypeScript processing at startup. On this Mac, the precompiled binary completed both scenarios faster. These measurements do not isolate the performance of `JSON.parse` or indicate how a long-running service would perform.

## Scope of this experiment

The [official ScriptC website](https://scriptc.dev/) describes building executables for macOS, Linux, and Windows, as well as static libraries for iOS and Android. This experiment only tested console processes on macOS arm64. A macOS graphical application would still require a user interface and packaging as an `.app`. On mobile platforms, compiled logic needs to be integrated into an application with its own interface. GUIs, mobile libraries, and running on phones have not been tested.
