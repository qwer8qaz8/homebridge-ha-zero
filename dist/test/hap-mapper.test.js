"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
const hap_mapper_1 = require("../src/hap-mapper");
const config_1 = require("../src/config");
(0, node_test_1.default)('maps light with brightness, color_temp, and hs_color', () => {
    const desc = (0, hap_mapper_1.describeHapMapping)({
        entity_id: 'light.living_room',
        state: 'on',
        attributes: {
            supported_color_modes: ['color_temp', 'hs'],
            brightness: 128,
        },
    });
    strict_1.default.ok(desc);
    strict_1.default.equal(desc.hapService, 'Lightbulb');
    strict_1.default.equal(desc.supportedFeatures.brightness, true);
    strict_1.default.equal(desc.supportedFeatures.colorTemp, true);
    strict_1.default.equal(desc.supportedFeatures.colorHs, true);
});
(0, node_test_1.default)('maps thermostat, lock, garage cover, camera, and sensors', () => {
    strict_1.default.equal((0, hap_mapper_1.describeHapMapping)({ entity_id: 'climate.hallway', state: 'heat', attributes: {} })?.hapService, 'Thermostat');
    strict_1.default.equal((0, hap_mapper_1.describeHapMapping)({ entity_id: 'lock.front_door', state: 'locked', attributes: {} })?.hapService, 'LockMechanism');
    strict_1.default.equal((0, hap_mapper_1.describeHapMapping)({ entity_id: 'cover.garage', state: 'closed', attributes: { device_class: 'garage' } })?.hapService, 'GarageDoorOpener');
    strict_1.default.equal((0, hap_mapper_1.describeHapMapping)({ entity_id: 'camera.driveway', state: 'idle', attributes: {} })?.hapService, 'CameraRTPStreamManagement');
    strict_1.default.equal((0, hap_mapper_1.describeHapMapping)({ entity_id: 'binary_sensor.hall_motion', state: 'off', attributes: { device_class: 'motion' } })?.hapService, 'MotionSensor');
    strict_1.default.equal((0, hap_mapper_1.isSupportedEntity)({ entity_id: 'sensor.uptime', state: '10', attributes: { device_class: 'duration' } }), false);
    strict_1.default.equal((0, hap_mapper_1.isSupportedEntity)({ entity_id: 'sensor.office_temp', state: '22.5', attributes: { device_class: 'temperature' } }), true);
});
(0, node_test_1.default)('converts brightness, color temperature, and Fahrenheit accurately', () => {
    strict_1.default.equal((0, hap_mapper_1.haBrightnessToPct)(255), 100);
    strict_1.default.equal((0, hap_mapper_1.haBrightnessToPct)(0), 0);
    strict_1.default.equal((0, hap_mapper_1.pctToHaBrightness)(100), 255);
    strict_1.default.equal((0, hap_mapper_1.kelvinToMireds)(4000), 250);
    strict_1.default.equal((0, hap_mapper_1.miredsToKelvin)(250), 4000);
    strict_1.default.ok(Math.abs((0, hap_mapper_1.fahrenheitToCelsius)(68) - 20) < 0.001);
});
(0, node_test_1.default)('ConfigManager generates Homebridge config.json and supports resetPairing', () => {
    const tmp = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), 'uhb-test-'));
    try {
        const cfg = new config_1.ConfigManager(tmp);
        const initial = cfg.get();
        strict_1.default.match(initial.bridgePin, /^\d{3}-\d{2}-\d{3}$/);
        strict_1.default.equal(node_fs_1.default.existsSync(cfg.homebridgeConfigPath), true);
        const hb = JSON.parse(node_fs_1.default.readFileSync(cfg.homebridgeConfigPath, 'utf8'));
        strict_1.default.equal(hb.bridge.pin, initial.bridgePin);
        strict_1.default.equal(hb.platforms[0].platform, 'HomeAssistantAutoBridge');
        const reset = cfg.resetPairing();
        strict_1.default.notEqual(reset.bridgeUsername, initial.bridgeUsername);
    }
    finally {
        node_fs_1.default.rmSync(tmp, { recursive: true, force: true });
    }
});
(0, node_test_1.default)('evaluateSmartFilter hides auxiliary/diagnostic/coil sensors by default and keeps room sensors', () => {
    strict_1.default.equal((0, hap_mapper_1.evaluateSmartFilter)({
        entity_id: 'sensor.living_room_ac_indoor_coil_temperature',
        state: '21.0',
        attributes: { device_class: 'temperature', friendly_name: 'Indoor Coil Temperature' },
    }).filtered, true);
    strict_1.default.equal((0, hap_mapper_1.evaluateSmartFilter)({
        entity_id: 'sensor.living_room_ac_indoor_temperature',
        state: '22.0',
        attributes: { device_class: 'temperature', friendly_name: 'Indoor Temperature' },
    }).filtered, true);
    strict_1.default.equal((0, hap_mapper_1.evaluateSmartFilter)({
        entity_id: 'sensor.router_cpu_temp',
        state: '45.0',
        attributes: { device_class: 'temperature', friendly_name: 'Router CPU Temp' },
    }, { entity_id: 'sensor.router_cpu_temp', device_id: null, area_id: null, name: null, disabled_by: null, entity_category: 'diagnostic' }).filtered, true);
    strict_1.default.equal((0, hap_mapper_1.evaluateSmartFilter)({
        entity_id: 'sensor.bedroom_temperature',
        state: '21.5',
        attributes: { device_class: 'temperature', friendly_name: 'Bedroom Temperature' },
    }).filtered, false);
});
