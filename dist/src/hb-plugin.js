"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HomeAssistantAutoBridgePlatform = exports.PLUGIN_NAME = exports.PLATFORM_NAME = void 0;
const config_1 = require("./config");
const ha_client_1 = require("./ha-client");
const bridge_1 = require("./bridge");
const server_1 = require("./server");
exports.PLATFORM_NAME = 'HomeAssistantAutoBridge';
exports.PLUGIN_NAME = 'homebridge-ha-zero';
/**
 * Genuine Homebridge DynamicPlatformPlugin running inside homebridge/docker-homebridge.
 * Proxies port 8581 -> internal Homebridge UI (:8580) with an injected "Home Assistant"
 * tab, /ha-ui + /ha-api/* endpoints, and /mcp on :8581/mcp.
 */
class HomeAssistantAutoBridgePlatform {
    log;
    config;
    api;
    accessories = new Map();
    constructor(log, config, api) {
        this.log = log;
        this.config = config;
        this.api = api;
        const storagePath = this.api.user.storagePath();
        const cfgManager = new config_1.ConfigManager(storagePath);
        const patch = {};
        if (typeof config.haUrl === 'string' && config.haUrl.trim()) {
            patch.haUrl = config.haUrl.trim();
        }
        if (typeof config.haToken === 'string' && config.haToken.trim()) {
            patch.haToken = config.haToken.trim();
        }
        if (typeof config.smartFilter === 'boolean') {
            patch.smartFilter = config.smartFilter;
        }
        if (typeof config.syncRooms === 'boolean') {
            patch.syncRooms = config.syncRooms;
        }
        if (Array.isArray(config.enabledDomains)) {
            patch.enabledDomains = config.enabledDomains;
        }
        if (Array.isArray(config.excludeEntities)) {
            patch.excludeEntities = config.excludeEntities;
        }
        if (Object.keys(patch).length > 0) {
            cfgManager.update(patch);
        }
        const ha = new ha_client_1.HomeAssistantClient();
        const bridge = new bridge_1.HomeKitAutoBridge(cfgManager, ha);
        const uiPort = Number(config.mcpPort || process.env.MCP_PORT || 8582);
        this.api.on('didFinishLaunching', async () => {
            if (!cfgManager.get().haUrl) {
                const candidates = await ha_client_1.HomeAssistantClient.discover();
                const first = candidates.find((c) => c.reachable);
                if (first) {
                    cfgManager.update({ haUrl: first.url });
                    this.log.info(`Auto-discovered Home Assistant at ${first.url}`);
                }
            }
            await bridge.start();
            const app = (0, server_1.createWebServer)(cfgManager, ha, bridge);
            const server = app.listen(uiPort, '0.0.0.0', () => {
                this.log.info(`Home Assistant Dashboard & /mcp listening on :${uiPort}`);
            });
            server.on('error', (err) => {
                this.log.warn(`Dashboard/MCP server on :${uiPort} could not bind (${err?.message || err}); bridge will continue running.`);
            });
        });
        this.api.on('shutdown', () => {
            ha.stop();
        });
    }
    configureAccessory(accessory) {
        this.accessories.set(accessory.UUID, accessory);
    }
}
exports.HomeAssistantAutoBridgePlatform = HomeAssistantAutoBridgePlatform;
exports.default = (api) => {
    api.registerPlatform(exports.PLUGIN_NAME, exports.PLATFORM_NAME, HomeAssistantAutoBridgePlatform);
};
