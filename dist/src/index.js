"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bridge_1 = require("./bridge");
const config_1 = require("./config");
const ha_client_1 = require("./ha-client");
const server_1 = require("./server");
async function main() {
    const port = Number(process.env.PORT || 8581);
    const config = new config_1.ConfigManager();
    const ha = new ha_client_1.HomeAssistantClient();
    const bridge = new bridge_1.HomeKitAutoBridge(config, ha);
    // Auto-discover Home Assistant on startup if URL is not yet configured
    if (!config.get().haUrl) {
        const candidates = await ha_client_1.HomeAssistantClient.discover();
        const first = candidates.find((c) => c.reachable);
        if (first) {
            config.update({ haUrl: first.url });
            bridge.log('info', `Auto-discovered Home Assistant at ${first.url}`);
        }
    }
    await bridge.start();
    const app = (0, server_1.createWebServer)(config, ha, bridge);
    const server = app.listen(port, '0.0.0.0', () => {
        bridge.log('info', `Web Dashboard & /mcp listening on http://0.0.0.0:${port}`);
    });
    const shutdown = async () => {
        bridge.log('info', 'Shutting down gracefully...');
        server.close();
        await bridge.stop();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
main().catch((err) => {
    console.error('Fatal startup error:', err);
    process.exit(1);
});
