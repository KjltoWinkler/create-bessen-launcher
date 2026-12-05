const { DistributionAPI } = require('helios-core/common')

const ConfigManager = require('./configmanager')

// Point this to your hosted distribution.json URL when deploying (e.g. GitHub Pages / VPS / R2).
exports.REMOTE_DISTRO_URL = 'https://pub-90c56f6957e64882a29f7ade2637578f.r2.dev/distribution.json'

const api = new DistributionAPI(
    ConfigManager.getLauncherDirectory(),
    null, // Injected forcefully by the preloader.
    null, // Injected forcefully by the preloader.
    exports.REMOTE_DISTRO_URL,
    false
)

exports.DistroAPI = api