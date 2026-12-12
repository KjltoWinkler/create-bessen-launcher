const fs = require('fs')
const path = require('path')

const target = path.join(__dirname, '..', 'node_modules', 'helios-core', 'dist', 'dl', 'DownloadEngine.js')

if (!fs.existsSync(target)) {
    process.exit(0)
}

let src = fs.readFileSync(target, 'utf8')
let changed = false

if (src.includes('fastq.promise(wrap, 15)')) {
    src = src.replace('fastq.promise(wrap, 15)', 'fastq.promise(wrap, 4)')
    changed = true
}

const oldSleep = 'await (0, NodeUtil_1.sleep)(1000);'
const newSleep = 'const retryAfter = Number(error?.response?.headers?.[\'retry-after\']); const delayMs = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(30000, retryAfter * 1000) : Math.min(15000, 1000 * Math.pow(2, retryCount - 1)); await (0, NodeUtil_1.sleep)(delayMs);'
if (src.includes(oldSleep)) {
    src = src.replace(oldSleep, newSleep)
    changed = true
}

const oldRetryFn = `function retryableError(error) {
    if (error instanceof got_1.RequestError) {
        // error.name === 'RequestError' means server did not respond.
        return error.name === 'RequestError' || error instanceof got_1.ReadError && error.code === 'ECONNRESET';
    }
    else {
        return false;
    }
}`
const newRetryFn = `function retryableError(error) {
    if (error instanceof got_1.HTTPError) {
        const code = error.response?.statusCode;
        return code === 429 || code === 502 || code === 503 || code === 504;
    }
    if (error instanceof got_1.RequestError) {
        // error.name === 'RequestError' means server did not respond.
        return error.name === 'RequestError' || error instanceof got_1.ReadError && error.code === 'ECONNRESET';
    }
    else {
        return false;
    }
}`

const normalized = src.replace(/\r\n/g, '\n')
if (normalized.includes(oldRetryFn)) {
    src = normalized.replace(oldRetryFn, newRetryFn)
    changed = true
}

if (changed) {
    fs.writeFileSync(target, src, 'utf8')
    console.log('Patched helios-core DownloadEngine.js for R2 rate limiting (concurrency=4, 429 retry + backoff).')
} else {
    console.log('helios-core DownloadEngine.js already patched.')
}
