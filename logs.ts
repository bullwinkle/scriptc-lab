import { report } from './report.ts'

console.log(report(process.argv[2] ?? 'requests.ndjson'))
