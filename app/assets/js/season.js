// Automatic seasonal branding helper (special events + meteorological seasons)
// Birthday: Aug 8 | Halloween: Oct 15 – Nov 2
// Spring: Mar–May | Summer: Jun–Aug | Autumn: Sep–Nov | Winter: Dec–Feb

function getCurrentSeason(date = new Date()){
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

const fs = require('fs')
const path = require('path')

function applySeasonalGameAssets(instanceDir, date = new Date()){
    if(!instanceDir || !fs.existsSync(instanceDir)){
        return false
    }
    const season = getCurrentSeason(date)
    const srcDir = path.join(__dirname, '..', 'images', 'seasons', 'game')
    const mappings = [
        [path.join(srcDir, `${season}_icon_48.png`), path.join(instanceDir, 'config', 'customwindowtitle', 'icon.png')],
        [path.join(srcDir, `${season}_pack_64.png`), path.join(instanceDir, 'resourcepacks', 'Create_Bessen', 'pack.png')],
        [path.join(srcDir, `${season}_bg.jpg`), path.join(instanceDir, 'config', 'fancymenu', 'assets', 'x1', 'bg.jpeg')]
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
    return applied > 0
}

module.exports = {
    getCurrentSeason,
    getSeasonalBranding,
    applySeasonalGameAssets
}
