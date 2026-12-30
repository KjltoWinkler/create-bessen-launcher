// Automatic seasonal branding helper (special events + meteorological seasons)
// Priority: BESSEN_SEASON env -> remote R2 season.json -> local date
// Birthday: Aug 8 | Halloween: Oct 15 – Nov 2
// Spring: Mar–May | Summer: Jun–Aug | Autumn: Sep–Nov | Winter: Dec–Feb

const fs = require('fs')
const https = require('https')
const path = require('path')

const VALID_SEASONS = new Set(['spring', 'summer', 'autumn', 'winter', 'halloween', 'birthday'])
const REMOTE_SEASON_URL = 'https://pub-90c56f6957e64882a29f7ade2637578f.r2.dev/season.json'

const SEASON_OVERLAYS = {
    winter: ['snowfall'],
    spring: ['butterflies'],
    summer: ['overgrowth'],
    autumn: ['leaves', 'birds'],
    halloween: ['bats'],
    birthday: ['confetti']
}
const SEASON_OVERLAY_FALLBACK = {
    spring: ['fireflies'],
    summer: ['fireflies'],
    halloween: ['fireflies']
}
const MANAGED_OVERLAYS = new Set(['snowfall', 'butterflies', 'overgrowth', 'leaves', 'birds', 'bats', 'confetti', 'fireflies'])

let cachedRemoteOverride = null

function getRemoteOverride(){
    if(cachedRemoteOverride && VALID_SEASONS.has(cachedRemoteOverride)) return cachedRemoteOverride
    const shared = (process.env.BESSEN_SEASON_REMOTE || '').trim().toLowerCase()
    return VALID_SEASONS.has(shared) ? shared : null
}

function fetchRemoteSeasonOverride(timeoutMs = 2000){
    return new Promise(resolve => {
        const req = https.get(REMOTE_SEASON_URL + '?t=' + Date.now(), { timeout: timeoutMs }, res => {
            if(res.statusCode !== 200){
                res.resume()
                return resolve(cachedRemoteOverride)
            }
            let raw = ''
            res.on('data', chunk => { raw += chunk })
            res.on('end', () => {
                try {
                    const data = JSON.parse(raw)
                    const val = typeof data.override === 'string' ? data.override.trim().toLowerCase() : null
                    cachedRemoteOverride = (val && VALID_SEASONS.has(val)) ? val : null
                    process.env.BESSEN_SEASON_REMOTE = cachedRemoteOverride || ''
                } catch (_) {
                    // ignore malformed JSON
                }
                resolve(cachedRemoteOverride)
            })
        })
        req.on('timeout', () => {
            req.destroy()
            resolve(cachedRemoteOverride)
        })
        req.on('error', () => {
            resolve(cachedRemoteOverride)
        })
    })
}

function getCurrentSeason(date = new Date()){
    const envOverride = (process.env.BESSEN_SEASON || '').trim().toLowerCase()
    if(VALID_SEASONS.has(envOverride)) return envOverride
    const remoteOverride = getRemoteOverride()
    if(remoteOverride) return remoteOverride

    const month = date.getMonth() + 1 // 1..12
    const day = date.getDate() // 1..31
    if(month === 8 && day === 8) return 'birthday'
    if((month === 10 && day >= 15) || (month === 11 && day <= 2)) return 'halloween'
    if(month >= 3 && month <= 5) return 'spring'
    if(month >= 6 && month <= 8) return 'summer'
    if(month >= 9 && month <= 11) return 'autumn'
    return 'winter'
}

function getSeasonalBranding(date = new Date()){
    const season = getCurrentSeason(date)
    return {
        season,
        sealCircle: `assets/images/seasons/${season}_icon.png`,
        loadingSeal: `assets/images/seasons/${season}_icon.png`,
        loadingText: 'assets/images/LoadingText.png',
        banner: `assets/images/seasons/${season}_banner.webp`
    }
}

function findFancyMenuLayoutFiles(dir){
    let results = []
    if(!fs.existsSync(dir)) return results
    for(const entry of fs.readdirSync(dir, { withFileTypes: true })){
        const fullPath = path.join(dir, entry.name)
        if(entry.isDirectory()){
            results = results.concat(findFancyMenuLayoutFiles(fullPath))
        } else if(entry.name.endsWith('.txt')){
            results.push(fullPath)
        }
    }
    return results
}

function applySeasonalFancyMenuOverlays(instanceDir, season){
    const customDir = path.join(instanceDir, 'config', 'fancymenu', 'customization')
    if(!fs.existsSync(customDir)){
        return false
    }
    const layoutFiles = findFancyMenuLayoutFiles(customDir)
    const primary = SEASON_OVERLAYS[season] || []
    const fallback = SEASON_OVERLAY_FALLBACK[season] || []
    let touched = 0

    for(const layoutPath of layoutFiles){
        const original = fs.readFileSync(layoutPath, 'utf8')
        const blocks = original.match(/decoration_overlay\s*\{[^}]*\}/g)
        if(!blocks || !blocks.length) continue

        // Skip screens where all decoration overlays are intentionally disabled (e.g. pause screen)
        const hasAnyEnabled = blocks.some(b => /show_decoration_overlay\s*=\s*true/i.test(b))
        if(!hasAnyEnabled) continue

        const availableTypes = new Set()
        for(const b of blocks){
            const m = b.match(/overlay_type\s*=\s*([a-z0-9_]+)/i)
            if(m) availableTypes.add(m[1].toLowerCase())
        }

        let activeList = primary.filter(t => availableTypes.has(t))
        if(!activeList.length){
            activeList = fallback.filter(t => availableTypes.has(t))
        }
        const active = new Set(activeList)

        const updated = original.replace(/(decoration_overlay\s*\{[^}]*\})/g, block => {
            const typeMatch = block.match(/overlay_type\s*=\s*([a-z0-9_]+)/i)
            if(!typeMatch) return block
            const overlayType = typeMatch[1].toLowerCase()
            if(!MANAGED_OVERLAYS.has(overlayType)) return block
            const desired = active.has(overlayType) ? 'true' : 'false'
            return block.replace(/(show_decoration_overlay\s*=\s*)(true|false)/i, `$1${desired}`)
        })
        if(updated !== original){
            fs.writeFileSync(layoutPath, updated, 'utf8')
        }
        touched++
    }
    return touched > 0
}

function applySeasonalGameAssets(instanceDir, date = new Date()){
    if(!instanceDir || !fs.existsSync(instanceDir)){
        return false
    }
    const season = getCurrentSeason(date)
    const srcDir = path.join(__dirname, '..', 'images', 'seasons', 'game')
    const mappings = [
        [path.join(srcDir, `${season}_icon_48.png`), path.join(instanceDir, 'config', 'customwindowtitle', 'icon.png')],
        [path.join(srcDir, `${season}_pack_64.png`), path.join(instanceDir, 'resourcepacks', 'Create_Bessen', 'pack.png')],
        [path.join(srcDir, `${season}_bg.jpg`), path.join(instanceDir, 'config', 'fancymenu', 'assets', 'x1', 'bg.jpeg')],
        [path.join(srcDir, `${season}_panorama.png`), path.join(instanceDir, 'resourcepacks', 'Create_Bessen', 'assets', 'minecraft', 'textures', 'gui', 'title', 'background', 'panorama_overlay.png')]
    ]

    let applied = 0
    for(const [src, dest] of mappings){
        if(!fs.existsSync(src)) continue
        const destDir = path.dirname(dest)
        if(!fs.existsSync(destDir)){
            fs.mkdirSync(destDir, { recursive: true })
        }
        fs.copyFileSync(src, dest)
        applied++
    }
    if(applySeasonalFancyMenuOverlays(instanceDir, season)){
        applied++
    }
    return applied > 0
}

module.exports = {
    getCurrentSeason,
    getSeasonalBranding,
    applySeasonalGameAssets,
    fetchRemoteSeasonOverride
}
