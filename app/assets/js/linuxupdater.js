const fs = require('fs')
const path = require('path')
const semver = require('semver')
const { execFile, spawn } = require('child_process')
const { Readable } = require('stream')
const { pipeline } = require('stream/promises')

const GITHUB_LATEST_URL = 'https://api.github.com/repos/KjltoWinkler/create-bessen-launcher/releases/latest'

let pendingUpdate = null
let checking = false

function isExtractedLinux(isDev) {
    if (isDev || process.platform !== 'linux' || process.env.APPIMAGE) {
        return false
    }
    const installDir = path.dirname(process.execPath)
    if (!fs.existsSync(path.join(installDir, 'AppRun'))) {
        return false
    }
    try {
        fs.accessSync(installDir, fs.constants.W_OK)
        return true
    } catch (_err) {
        return false
    }
}

async function checkAndPrepareLinuxUpdate(currentVersion, sender) {
    if (checking) return
    checking = true
    sender.send('autoUpdateNotification', 'checking-for-update')

    try {
        const res = await fetch(GITHUB_LATEST_URL, {
            headers: {
                'Accept': 'application/vnd.github+json',
                'User-Agent': 'Create-Bessen-Launcher'
            }
        })
        if (!res.ok) {
            throw new Error(`GitHub API HTTP ${res.status}`)
        }
        const release = await res.json()
        const latestVersion = semver.valid(semver.coerce(release.tag_name))
        if (!latestVersion || !semver.gt(latestVersion, currentVersion)) {
            sender.send('autoUpdateNotification', 'update-not-available')
            return
        }

        const asset = Array.isArray(release.assets)
            ? release.assets.find(a => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.appimage'))
            : null
        if (!asset || !asset.browser_download_url) {
            throw new Error('Keine Linux-AppImage-Datei im Release gefunden.')
        }

        const info = {
            version: latestVersion,
            releaseName: release.name || `v${latestVersion}`,
            releaseNotes: release.body || ''
        }
        sender.send('autoUpdateNotification', 'update-available', info)

        if (pendingUpdate && pendingUpdate.version === latestVersion && fs.existsSync(pendingUpdate.extractedDir)) {
            sender.send('autoUpdateNotification', 'update-downloaded', info)
            return
        }

        const workDir = `/tmp/create-bessen-update-${latestVersion}`
        const appImagePath = `${workDir}.AppImage`
        const extractedDir = path.join(workDir, 'squashfs-root')

        fs.rmSync(workDir, { recursive: true, force: true })
        fs.rmSync(appImagePath, { force: true })
        fs.mkdirSync(workDir, { recursive: true })

        const dlRes = await fetch(asset.browser_download_url, {
            headers: { 'User-Agent': 'Create-Bessen-Launcher' }
        })
        if (!dlRes.ok || !dlRes.body) {
            throw new Error(`Download fehlgeschlagen (HTTP ${dlRes.status})`)
        }
        await pipeline(Readable.fromWeb(dlRes.body), fs.createWriteStream(appImagePath))
        fs.chmodSync(appImagePath, 0o755)

        await new Promise((resolve, reject) => {
            execFile(appImagePath, ['--appimage-extract'], { cwd: workDir }, err => {
                if (err) reject(err)
                else resolve()
            })
        })

        fs.rmSync(appImagePath, { force: true })
        if (!fs.existsSync(path.join(extractedDir, 'AppRun'))) {
            throw new Error('AppImage-Entpackung fehlgeschlagen.')
        }

        pendingUpdate = {
            version: latestVersion,
            workDir,
            extractedDir
        }
        sender.send('autoUpdateNotification', 'update-downloaded', info)
    } catch (err) {
        sender.send('autoUpdateNotification', 'realerror', { message: err.message, code: err.code || 'LINUX_UPDATER_ERROR' })
    } finally {
        checking = false
    }
}

function installPreparedLinuxUpdate(app, win) {
    if (!pendingUpdate || !fs.existsSync(pendingUpdate.extractedDir)) {
        return false
    }
    const installDir = path.dirname(process.execPath)
    const { workDir, extractedDir } = pendingUpdate

    if (win) {
        win.removeAllListeners('close')
        win.hide()
    }

    const script = [
        `while kill -0 ${process.pid} 2>/dev/null; do sleep 0.2; done`,
        'rm -rf "$INSTALL_DIR"/*',
        'cp -a "$EXTRACTED_DIR"/. "$INSTALL_DIR"/',
        'rm -rf "$WORK_DIR"',
        'nohup "$INSTALL_DIR/AppRun" >/dev/null 2>&1 &'
    ].join('; ')

    const child = spawn('/bin/sh', ['-c', script], {
        detached: true,
        stdio: 'ignore',
        env: {
            ...process.env,
            INSTALL_DIR: installDir,
            EXTRACTED_DIR: extractedDir,
            WORK_DIR: workDir
        }
    })
    child.unref()

    setImmediate(() => {
        app.quit()
    })
    return true
}

module.exports = {
    isExtractedLinux,
    checkAndPrepareLinuxUpdate,
    installPreparedLinuxUpdate
}
