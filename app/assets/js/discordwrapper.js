// Work in progress
const { LoggerUtil } = require('helios-core')

const logger = LoggerUtil.getLogger('DiscordWrapper')

const { Client } = require('discord-rpc-patch')

const Lang = require('./langloader')

let client
let activity
let isReady = false

exports.initRPC = function(genSettings, servSettings, initialDetails = Lang.queryJS('discord.waiting')){
    if(client != null){
        activity.details = initialDetails
        activity.state = Lang.queryJS('discord.state', {shortId: servSettings.shortId})
        activity.largeImageKey = servSettings.largeImageKey
        activity.largeImageText = servSettings.largeImageText
        activity.smallImageKey = genSettings.smallImageKey
        activity.smallImageText = genSettings.smallImageText
        if(isReady){
            client.setActivity(activity).catch(() => {})
        }
        return
    }

    isReady = false
    client = new Client({ transport: 'ipc' })

    activity = {
        details: initialDetails,
        state: Lang.queryJS('discord.state', {shortId: servSettings.shortId}),
        largeImageKey: servSettings.largeImageKey,
        largeImageText: servSettings.largeImageText,
        smallImageKey: genSettings.smallImageKey,
        smallImageText: genSettings.smallImageText,
        startTimestamp: new Date().getTime(),
        buttons: [
            {
                label: 'Launcher herunterladen',
                url: 'https://github.com/KjltoWinkler/create-bessen-launcher/releases'
            }
        ],
        instance: false
    }

    client.on('ready', () => {
        isReady = true
        logger.info('Discord RPC Connected')
        client.setActivity(activity).catch(() => {})
    })
    
    client.login({clientId: genSettings.clientId}).catch(error => {
        if(error.message.includes('ENOENT')) {
            logger.info('Unable to initialize Discord Rich Presence, no client detected.')
        } else {
            logger.info('Unable to initialize Discord Rich Presence: ' + error.message, error)
        }
        client = null
        isReady = false
    })
}

exports.updateDetails = function(details){
    if(!activity) return
    activity.details = details
    if(client && isReady){
        client.setActivity(activity).catch(() => {})
    }
}

exports.shutdownRPC = function(){
    if(!client) return
    isReady = false
    try { client.clearActivity() } catch(_e) {}
    try { client.destroy() } catch(_e) {}
    client = null
    activity = null
}