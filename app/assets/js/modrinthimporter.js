const fs = require('fs-extra')
const os = require('os')
const path = require('path')
const ConfigManager = require('./configmanager')

const PERSONAL_FILES = [
    'options.txt',
    'optionsshaders.txt',
    'servers.dat',
    'hotbar.nbt'
]

const PERSONAL_DIRS = [
    'journeymap',
    'schematics',
    'blueprints',
    'saves',
    'screenshots',
    'emotes',
    'itemscroller',
    'tacz'
]

function getModrinthProfilesRoots() {
    const home = os.homedir()
    if (process.platform === 'win32') {
        const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming')
        return [path.join(appData, 'ModrinthApp', 'profiles')]
    }
    if (process.platform === 'darwin') {
        return [path.join(home, 'Library', 'Application Support', 'ModrinthApp', 'profiles')]
    }
    const xdgData = process.env.XDG_DATA_HOME || path.join(home, '.local', 'share')
    const xdgConfig = process.env.XDG_CONFIG_HOME || path.join(home, '.config')
    return [
        path.join(home, '.var', 'app', 'com.modrinth.ModrinthApp', 'data', 'ModrinthApp', 'profiles'),
        path.join(xdgData, 'ModrinthApp', 'profiles'),
        path.join(xdgConfig, 'ModrinthApp', 'profiles')
    ]
}

function scoreProfileName(name) {
    const lower = name.toLowerCase()
    if (lower.includes('bessen')) return 3
    if (lower.includes('create')) return 2
    return 1
}

function detectModrinthProfiles() {
    const seen = new Set()
    const profiles = []

    for (const root of getModrinthProfilesRoots()) {
        if (!fs.existsSync(root)) continue
        let entries = []
        try {
            entries = fs.readdirSync(root, { withFileTypes: true })
        } catch (_err) {
            continue
        }
        for (const entry of entries) {
            if (!entry.isDirectory()) continue
            const fullPath = path.join(root, entry.name)
            if (seen.has(fullPath)) continue
            const looksLikeMc =
                fs.existsSync(path.join(fullPath, 'options.txt')) ||
                fs.existsSync(path.join(fullPath, 'mods')) ||
                fs.existsSync(path.join(fullPath, 'config'))
            if (!looksLikeMc) continue
            seen.add(fullPath)
            profiles.push({
                name: entry.name,
                path: fullPath,
                score: scoreProfileName(entry.name)
            })
        }
    }

    profiles.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    return profiles
}

function getPreferredModrinthProfile() {
    const profiles = detectModrinthProfiles()
    return profiles.find(p => p.score >= 2) || null
}

function getTargetInstanceDir(serverId) {
    return path.join(ConfigManager.getInstanceDirectory(), serverId)
}

function hasExistingInstanceOptions(serverId) {
    return fs.existsSync(path.join(getTargetInstanceDir(serverId), 'options.txt'))
}

async function importModrinthProfile(sourceDir, serverId) {
    if (!sourceDir || !fs.existsSync(sourceDir)) {
        throw new Error('Der ausgewählte Modrinth-Profilordner existiert nicht.')
    }
    const stat = await fs.stat(sourceDir)
    if (!stat.isDirectory()) {
        throw new Error('Der ausgewählte Pfad ist kein Ordner.')
    }

    const targetDir = getTargetInstanceDir(serverId)
    await fs.ensureDir(targetDir)

    const importedItems = []

    for (const fileName of PERSONAL_FILES) {
        const src = path.join(sourceDir, fileName)
        if (!fs.existsSync(src)) continue
        const dest = path.join(targetDir, fileName)
        await fs.copy(src, dest, { overwrite: true, dereference: true })
        importedItems.push(fileName)
    }

    for (const dirName of PERSONAL_DIRS) {
        const src = path.join(sourceDir, dirName)
        if (!fs.existsSync(src)) continue
        const srcStat = await fs.stat(src)
        if (!srcStat.isDirectory()) continue
        const dest = path.join(targetDir, dirName)
        await fs.copy(src, dest, { overwrite: true, dereference: true })
        importedItems.push(`${dirName}/`)
    }

    return {
        importedItems,
        targetDir
    }
}

module.exports = {
    detectModrinthProfiles,
    getPreferredModrinthProfile,
    getTargetInstanceDir,
    hasExistingInstanceOptions,
    importModrinthProfile
}
