"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigManager = exports.DEFAULT_DOMAINS = void 0;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const node_crypto_1 = __importDefault(require("node:crypto"));
exports.DEFAULT_DOMAINS = [
    'light',
    'switch',
    'input_boolean',
    'fan',
    'climate',
    'lock',
    'cover',
    'sensor',
    'binary_sensor',
    'camera',
];
function generateMacUsername() {
    const bytes = node_crypto_1.default.randomBytes(5);
    const parts = ['0E', ...Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase())];
    return parts.join(':');
}
function generatePin() {
    const a = String(node_crypto_1.default.randomInt(100, 999));
    const b = String(node_crypto_1.default.randomInt(10, 99));
    const c = String(node_crypto_1.default.randomInt(100, 999));
    return `${a}-${b}-${c}`;
}
function generateSetupId() {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let out = '';
    for (let i = 0; i < 4; i++) {
        out += chars[node_crypto_1.default.randomInt(0, chars.length)];
    }
    return out;
}
class ConfigManager {
    configDir;
    settingsPath;
    homebridgeConfigPath;
    settings;
    constructor(configDir = process.env.CONFIG_DIR || node_path_1.default.resolve(process.cwd(), 'config')) {
        this.configDir = configDir;
        this.settingsPath = node_path_1.default.join(configDir, 'settings.json');
        this.homebridgeConfigPath = node_path_1.default.join(configDir, 'config.json');
        node_fs_1.default.mkdirSync(this.configDir, { recursive: true });
        this.settings = this.loadSettings();
        this.syncHomebridgeConfigFile();
    }
    loadSettings() {
        const defaults = {
            haUrl: process.env.HA_URL || '',
            haToken: process.env.HA_TOKEN || '',
            bridgeName: process.env.BRIDGE_NAME || 'Umbrel HomeKit',
            bridgeUsername: generateMacUsername(),
            bridgePin: process.env.BRIDGE_PIN || generatePin(),
            bridgePort: Number(process.env.HAP_PORT || 51826),
            setupId: generateSetupId(),
            smartFilter: true,
            includedEntities: [],
            excludedEntities: [],
            excludedRooms: [],
            includeDomains: [...exports.DEFAULT_DOMAINS],
        };
        if (node_fs_1.default.existsSync(this.settingsPath)) {
            try {
                const parsed = JSON.parse(node_fs_1.default.readFileSync(this.settingsPath, 'utf8'));
                const merged = {
                    ...defaults,
                    ...parsed,
                    haUrl: process.env.HA_URL || parsed.haUrl || defaults.haUrl,
                    haToken: process.env.HA_TOKEN || parsed.haToken || defaults.haToken,
                    smartFilter: typeof parsed.smartFilter === 'boolean' ? parsed.smartFilter : true,
                    includedEntities: Array.isArray(parsed.includedEntities) ? parsed.includedEntities : [],
                    excludedEntities: Array.isArray(parsed.excludedEntities) ? parsed.excludedEntities : [],
                    excludedRooms: Array.isArray(parsed.excludedRooms) ? parsed.excludedRooms : [],
                    includeDomains: Array.isArray(parsed.includeDomains) && parsed.includeDomains.length > 0
                        ? parsed.includeDomains
                        : [...exports.DEFAULT_DOMAINS],
                };
                return merged;
            }
            catch {
                // Fall through to defaults if corrupted
            }
        }
        this.writeSettings(defaults);
        return defaults;
    }
    writeSettings(settings) {
        node_fs_1.default.writeFileSync(this.settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    }
    get() {
        return { ...this.settings };
    }
    update(patch) {
        this.settings = {
            ...this.settings,
            ...patch,
        };
        this.writeSettings(this.settings);
        this.syncHomebridgeConfigFile();
        return this.get();
    }
    resetPairing() {
        // Remove Homebridge persist/accessories cache so Apple Home can re-pair cleanly
        for (const dirName of ['persist', 'accessories']) {
            const target = node_path_1.default.join(this.configDir, dirName);
            if (node_fs_1.default.existsSync(target)) {
                node_fs_1.default.rmSync(target, { recursive: true, force: true });
            }
        }
        return this.update({
            bridgeUsername: generateMacUsername(),
            bridgePin: generatePin(),
            setupId: generateSetupId(),
        });
    }
    /**
     * Keeps a valid Homebridge config.json in sync so standard Homebridge
     * plugins or advanced user customizations work alongside auto-bridging.
     */
    syncHomebridgeConfigFile() {
        let existing = {};
        if (node_fs_1.default.existsSync(this.homebridgeConfigPath)) {
            try {
                existing = JSON.parse(node_fs_1.default.readFileSync(this.homebridgeConfigPath, 'utf8'));
            }
            catch {
                existing = {};
            }
        }
        const platforms = Array.isArray(existing.platforms) ? existing.platforms : [];
        const hasAutoPlatform = platforms.some((p) => p?.platform === 'HomeAssistantAutoBridge');
        const updatedPlatforms = hasAutoPlatform
            ? platforms
            : [{ platform: 'HomeAssistantAutoBridge', name: 'Home Assistant Auto-Bridge' }, ...platforms];
        const merged = {
            ...existing,
            bridge: {
                ...(existing.bridge || {}),
                name: this.settings.bridgeName,
                username: this.settings.bridgeUsername,
                port: this.settings.bridgePort,
                pin: this.settings.bridgePin,
                manufacturer: 'Umbrel HomeKit Bridge',
                model: 'Homebridge Auto-HA',
            },
            accessories: Array.isArray(existing.accessories) ? existing.accessories : [],
            platforms: updatedPlatforms,
        };
        node_fs_1.default.writeFileSync(this.homebridgeConfigPath, JSON.stringify(merged, null, 2), 'utf8');
    }
}
exports.ConfigManager = ConfigManager;
