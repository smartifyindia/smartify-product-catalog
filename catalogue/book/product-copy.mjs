// Copy for the product pages: a page per product. Same owner rule as copy.mjs: plain, direct, no counting
// slogans, no superlatives, no questions or exclamations. Every figure here is in products.json or facts.json;
// anything unconfirmed is a spec row that prints "Confirming" (see facts.json).
//
// Per product: `does` (one sentence), `how` (the note under the drawing), `goodFor`, `need`, and `dg`, the labels for
// the drawing. The drawing kind comes from the product's device_type (product-pages.mjs, DIAGRAM_BY_TYPE).

export const RANGE = {
  tac: 'TAC · Switches',
  toq: 'TOQ · Touch panels',
  interface: 'Interface · Wall screens and scene controls',
  layer: 'Layer · Retrofit modules',
  lume: 'Lume · LED strip controllers',
  reach: 'Reach · AC and TV control',
  aware: 'Aware · Sensors',
  core: 'Core · Hubs and gateways',
};

// Page order inside each range: simple to specialised. Products missing here follow in families.json order.
export const ORDER = {
  tac: ['TAC 1', 'TAC 2', 'TAC 3', 'TAC 4', 'TAC 6+', 'TAC 6', 'TAC SS', 'TAC HL', 'TAC F', 'TAC SH', 'TAC K', 'TAC S'],
  toq: ['TOQ 4T', 'TOQ 8T', 'TOQ 10T', 'TOQ 4T+1S', 'TOQ 8T+1S', 'TOQ 10T+3S', 'TOQ 4T+2F', 'TOQ 8T+1F', 'TOQ 4T+2F+1S'],
  interface: ['Interface 10', 'Interface 4', 'Interface Scene'],
  layer: ['Layer Relay 1', 'Layer Relay 2', 'Layer Relay 1 HL', 'Layer Dimmer 1', 'Layer Dimmer 2', 'Layer Dimmer Analog', 'Layer Shutter'],
  lume: ['Lume CV Dim', 'Lume CV RGB+', 'Lume CC-CCT'],
  reach: ['Reach IR', 'Reach IR+', 'Reach IR Pro'],
  aware: ['Aware Motion', 'Aware Wave', 'Aware Wave Pro', 'Aware Contact', 'Aware Vibration'],
  core: ['Core LAN', 'Core Matter', 'Convergia', 'Core VRV', 'Core DALI'],
};

// Product pages that show the product in a room: the scene is generated with a look-alike of the product already in
// it (never a pasted render), and our real render sits below it on a light band with the name and where it goes
// (owner, 2026-11-29). `room` is the scene plate (rooms/manifest.json), `caption` the one-line placement, `dark` puts
// the render on a white band instead of the grey one, so a black product reads.
export const SCENE = {
  'Interface 10': { room: 'scene-interface-10', caption: 'On the dining-room wall, beside the doorway', dark: true },
  'Interface 4': { room: 'scene-interface-4', caption: 'On the wall by the bedroom door, at switch height' },
  'Interface Scene': { room: 'scene-interface-scene', caption: 'On the wall beside the sofa, or picked up and used in the hand' },
  'Reach IR': { room: 'scene-reach-ir', caption: 'On the TV console, next to the set-top box', dark: true },
  'Reach IR+': { room: 'scene-reach-ir-plus', caption: 'On the media console, next to the set-top box', dark: true },
  'Reach IR Pro': { room: 'scene-reach-ir-pro', caption: 'On the wall below the AC, about 150 cm up', dark: true },
  'Aware Motion': { room: 'scene-aware-motion', caption: 'High in a corridor corner' },
  'Aware Wave': { room: 'scene-aware-wave', caption: 'On the wall above a study desk, on USB power' },
  'Aware Wave Pro': { room: 'scene-aware-wave-pro', caption: 'Flush in the living-room ceiling' },
  'Aware Contact': { room: 'scene-aware-contact', caption: 'On the main door frame, with the magnet on the door' },
  'Aware Vibration': { room: 'scene-aware-vibration', caption: 'On a wardrobe door' },
  'Core LAN': { room: 'scene-core-lan', caption: 'On a shelf next to the router, on a network cable' },
  'Core Matter': { room: 'scene-core-matter', caption: 'On a shelf next to the router, on a network cable' },
  'Convergia': { room: 'scene-convergia', caption: 'On a shelf in the media cabinet', dark: true },
  'Core VRV': { room: 'scene-core-vrv', caption: 'In the electrical panel', dark: true },
  'Core DALI': { room: 'scene-core-dali', caption: 'On the DIN rail in the electrical panel' },
};
// Hidden hardware led by what it does: the light it makes, with the controller's render on the band below. `oy`: how
// far the 800x900 plate (shown 700 wide) is lifted inside the scene box, so the light stays in view.
export const OUTCOME = {
  'Lume CV Dim': { room: 'lume-cv-dim', oy: 0, tag: 'A fixed-colour strip under a shelf, dimmed to a glow' },
  'Lume CV RGB+': { room: 'lume-rgb', oy: 190, tag: 'A soft colour glow behind the headboard' },
  'Lume CC-CCT': { room: 'lume-cct', oy: 110, tag: 'Daytime white from a linear fixture over the island' },
};
export const OUT_OF_SIGHT = 'The controller, out of sight';
// Layer pages lead with what the module does in a room, with live app controls drawn over the photo, and the module
// in an exploded view of the switch ("Behind your switch": box at the back, module, plate in front) on the band below.
// `room` is the half-page plate, `box` the exploded view (none for Dimmer Analog: its render goes on the band), `oy`
// how far the 800x900 plate (shown 700 wide) is lifted inside the scene box; the overlay's positions come from the
// plate's `marks` in rooms/manifest.json. The values shown are examples, not specs.
export const BEHIND = 'Behind your switch';
export const IN_BOX = 'it fits in the box, and your switch plate goes back on.';
export const IN_BOX_DIN = 'it fits in the box, or on a DIN rail in the panel, and your switch plate goes back on.';
export const LAYER_VIEW = {
  'Layer Relay 1': { room: 'layer-switch-on', box: 'layer-exploded-relay-1', pins: [{ at: 'switch', label: 'Your switch · Light', state: 'On', on: true, side: 'up' }] },
  'Layer Relay 2': {
    room: 'layer-relay2', box: 'layer-exploded-relay-2',
    pins: [{ at: 'light', label: 'Channel 1 · Ceiling light', state: 'On', on: true, side: 'left' }, { at: 'fan', label: 'Channel 2 · Fan', state: 'Off', side: 'right' }],
  },
  'Layer Relay 1 HL': { room: 'layer-hl', oy: 0, box: 'layer-exploded-relay-1-hl', din: true, ring: 'geyser', chip: { title: 'Geyser', value: 'On at 6:00 am' } },
  'Layer Dimmer 1': { room: 'layer-dimmer', box: 'layer-exploded-dimmer-1', sliders: [{ label: 'Brightness', value: 40 }], place: 'wall' },
  'Layer Dimmer 2': { room: 'layer-dimmer-2', box: 'layer-exploded-dimmer-2', sliders: [{ label: 'Downlights', value: 60 }, { label: 'Pendant', value: 30 }], place: 'top' },
  'Layer Dimmer Analog': {
    room: 'layer-analog', sliders: [{ label: 'Linear lights', value: 70 }], place: 'wall',
    inset: ['In the panel', 'it sits on a DIN rail in the electrical panel, not behind a switch.'],
  },
  'Layer Shutter': { room: 'layer-shutter', box: 'layer-exploded-shutter', buttons: ['Open', 'Stop', 'Close'], level: 'Curtain 50%', at: 'curtain' },
};
/** Every white casing in the book: small thumbnails of these sit on stone too (contents, scenes). */
export const WHITE_CASING = new Set(['Aware Motion', 'Aware Wave', 'Aware Wave Pro', 'Aware Contact', 'Aware Vibration', 'Interface Scene',
  'Core LAN', 'Core Matter', 'Core VRV', 'Core DALI', ...Object.keys(OUTCOME), 'Layer Relay 1 HL', 'Layer Dimmer Analog', 'Layer Shutter']);

export const HEAD = { how: 'How it works', goodFor: 'Good for', need: 'You need', worksWith: 'Works with', finishes: 'Finishes', warranty: 'Warranty' };
export const FINISH_LINE = { tac: 'Shown in White, Grey and Gold.', toq: 'Glass in White or Black. Frame in Silver, Gold or Black.', combos: 'Combinations' };
export const APPLE_NOTE = 'Apple Home via Core Matter.';
export const APPLE_THROUGH = 'Apple Home works through Core Matter.';

const HUB = 'Core, the hub, for the app, voice and scenes';
const SPARKY = 'An electrician to fit it in place of the old switch';
const APP = 'App, voice and scenes, through the hub';
const CHANNEL = 'A channel is a circuit that switches on and off by itself.';
const SCENE_BUTTONS = ['Morning', 'Leaving', 'Movie', 'Dinner', 'Reading', 'Good night'];
const GOOD_NIGHT = [
  { icon: 'lamp', label: 'Lights', state: 'Switch off' },
  { icon: 'curtain', label: 'Curtains', state: 'Close' },
  { icon: 'ac', label: 'AC', state: 'Night setting' },
];
const tacRelay = (plate, cols, outputs) => ({ control: { plate, cols, pressed: 0 }, outputs, app: APP, channelTag: 'Channel' });
const touch = (keys, fans, socket, extra = {}) => ({
  keys, fans, socket, caption: 'Glass panel, backlit touch keys',
  lightsLabel: 'Light circuits', lightsState: `${keys} keys, each its own circuit`, moreLabel: `First 4 of ${keys} shown`,
  fanLabel: fans > 1 ? 'Ceiling fans' : 'Ceiling fan', fanState: fans > 1 ? `${fans} fan channels` : 'Fan channel',
  socketLabel: 'Socket', socketState: 'In the same glass', ...extra,
});
const toqNeed = ['Core, the hub, for the app, voice and scenes', 'An electrician to fit it in the modular box', 'An external contactor for loads above 4 A'];

export const PRODUCTS = {
  // --- TAC -----------------------------------------------------------------------------------------
  'TAC 1': {
    does: 'Switches a light or fan circuit from the wall, the app or your voice assistant.',
    how: `${CHANNEL} TAC 1 has a channel, switched by the relay inside the plate.`,
    dg: tacRelay(['Ceiling light'], 1, [{ icon: 'lamp', label: 'Ceiling light', state: 'On', on: true }]),
    goodFor: ['Bedside, study and passage lights', 'A fan that only needs on and off. For speed, see TAC F'],
    need: [HUB, SPARKY, 'An external contactor for loads above 4 A'],
  },
  'TAC 2': {
    does: 'Switches 2 circuits from the same plate, each on its own, such as the ceiling light and the fan.',
    how: `${CHANNEL} TAC 2 has 2 channels, so the light can be on while the fan stays off.`,
    dg: tacRelay(['Ceiling light', 'Fan'], 1, [{ icon: 'lamp', label: 'Ceiling light', state: 'On', on: true }, { icon: 'fan', label: 'Fan', state: 'Off' }]),
    goodFor: ['Bedrooms: the main light and the fan', 'A light and a fan on the same wall'],
    need: [HUB, SPARKY],
  },
  'TAC 3': {
    does: 'Switches 3 circuits from the same plate, each on its own.',
    how: `${CHANNEL} Each button has its own: here the ceiling light and wall lights are on, and the fan is off.`,
    dg: tacRelay(['Ceiling light', 'Wall lights', 'Fan'], 1, [{ icon: 'lamp', label: 'Ceiling light', state: 'On', on: true }, { icon: 'lamp', label: 'Wall lights', state: 'On', on: true }, { icon: 'fan', label: 'Fan', state: 'Off' }]),
    goodFor: ['Living rooms and main bedrooms', 'The switch by the door of a room with a fan'],
    need: [HUB, SPARKY],
  },
  'TAC 4': {
    does: 'Switches 4 circuits from the same plate, each on its own.',
    how: `${CHANNEL} Each button has its own, so the cove light can stay on while the ceiling light is off.`,
    dg: tacRelay(['Ceiling', 'Cove', 'Wall', 'Fan'], 2, [
      { icon: 'lamp', label: 'Ceiling light', state: 'Off' }, { icon: 'lamp', label: 'Cove light', state: 'On', on: true },
      { icon: 'lamp', label: 'Wall lights', state: 'On', on: true }, { icon: 'fan', label: 'Fan', state: 'Off' }]),
    goodFor: ['Large living rooms', 'Rooms with ceiling, cove and wall lights'],
    need: [HUB, SPARKY],
  },
  'TAC 6+': {
    does: 'Switches 4 circuits directly and runs 2 scenes, from the same plate.',
    how: 'The 4 load buttons each switch their own circuit and share 10 A in total. The 2 scene buttons have no relay: they ask the hub to run a scene.',
    dg: {
      buttons: ['Ceiling', 'Cove', 'Wall', 'Fan', 'Movie', 'Good night'], sceneIdx: [4, 5],
      loads: [{ icon: 'lamp', label: 'Ceiling light', state: 'Load button', on: true }, { icon: 'lamp', label: 'Cove light', state: 'Load button', on: true },
        { icon: 'lamp', label: 'Wall lights', state: 'Load button' }, { icon: 'fan', label: 'Fan', state: 'Load button' }],
      loadLabel: 'Wired to their circuits', sceneLabel: 'Scene buttons, to the hub', sceneDevices: 'Lights, curtains, AC',
    },
    goodFor: ['Living rooms: the room’s lights plus the scenes you use most', 'Bedrooms, with Good night by the bed'],
    need: ['Core, the hub. Scene buttons need it', SPARKY, 'An external contactor for loads above 2 A'],
  },
  'TAC 6': {
    does: 'Runs scenes from the wall: a button sets several lights, the curtains and the AC together.',
    how: 'A scene button does not switch a light itself. It has no relay. It tells the hub, and the hub runs the scene on every device in it.',
    dg: { buttons: SCENE_BUTTONS, pressed: 5, caption: 'No relay in the plate', via: 'Over Zigbee', devices: GOOD_NIGHT },
    goodFor: ['By the main door: Leaving and Back home', 'By the bed: Good night', 'Living rooms: Movie and Dinner'],
    need: ['Core, the hub, to run the scenes', 'The devices each scene acts on', SPARKY],
  },
  'TAC SS': {
    does: 'A battery scene switch with 6 buttons that fixes to a wall or moves around, with no wiring.',
    how: 'It has no relay and no wires. A press goes to the hub over Zigbee, and the hub runs the scene.',
    dg: { buttons: SCENE_BUTTONS, pressed: 5, caption: 'Battery, no wiring', via: 'Over Zigbee', devices: GOOD_NIGHT },
    wireless: true,
    goodFor: ['Beside the bed or the sofa', 'Kitchen islands and walls with no wiring', 'Rented homes, where the walls stay closed'],
    need: ['Core, the hub, to run the scenes', 'No electrician: it mounts on the wall or a surface'],
  },
  'TAC HL': {
    does: 'Switches a geyser, a heater or a pump from the wall, the app or a schedule.',
    how: 'A heavy-load relay sits inside the plate. Put the geyser on a schedule, or switch it off from anywhere.',
    dg: tacRelay(['Geyser'], 1, [{ icon: 'geyser', label: 'Geyser', state: 'On, on a schedule', on: true }]),
    goodFor: ['Bathroom geysers', 'Water pumps and heaters'],
    need: ['Correctly sized cable and circuit protection', 'A qualified electrician', 'Core, the hub, for the app and schedules'],
  },
  'TAC F': {
    does: 'A fan regulator: turns a ceiling fan on and off and sets its speed at the wall.',
    how: 'It is not a smart switch. It has no app, voice or hub control. Use it with a ceiling fan of up to 150 W.',
    dg: { button: 'Fan', caption: 'Fan control on the plate', wire: 'Fan channel', fan: 'Ceiling fan', speed: 'Speed, from slow to fast' },
    goodFor: ['Bedrooms and living rooms with a ceiling fan', 'Next to a TAC 2 or TAC 3 for the lights'],
    need: [SPARKY],
  },
  'TAC SH': {
    does: 'Opens, stops and closes motorised curtains and blinds from the wall, the app or a schedule.',
    how: 'Open, Stop and Close each have a button. It drives an AC curtain or blind motor, and is not for use as a light switch.',
    dg: { plate: ['Open', 'Stop', 'Close'], caption: 'Open, Stop, Close', motor: 'AC motor', curtain: 'Curtain or blind' },
    goodFor: ['Living room and bedroom curtains', 'Blinds that open in the morning and close at night'],
    need: ['An AC curtain or blind motor', HUB, SPARKY],
  },
  'TAC K': {
    does: 'A dial that sets the brightness and colour temperature of up to 3 lights or lighting groups.',
    how: 'It sends commands through the hub and does not switch power itself. The lights it sets need their own dimmer, such as a Layer Dimmer or a Lume controller.',
    dg: { turn: 'Turn: brightness or colour temperature', press: 'Press: the next light or group', via: 'Over Zigbee', lights: ['Light or group 1', 'Light or group 2', 'Light or group 3'] },
    goodFor: ['Living rooms and bedrooms with dimmable lights', 'Tunable-white lighting, warm to cool'],
    need: ['Core, the hub', 'Dimmable smart lights, on a Layer Dimmer or a Lume controller'],
  },
  'TAC S': {
    does: 'A 6 A socket in the TAC plate style, for the same row as your TAC switches.',
    how: 'A socket that matches the switches beside it in finish and size.',
    dg: { mains: 'Mains', socket: 'TAC S', appliance: 'Lamp or charger' },
    goodFor: ['Bedside and desk plug points', 'A row of TAC switches with a socket in it'],
    need: [SPARKY],
  },

  // --- TOQ -----------------------------------------------------------------------------------------
  'TOQ 4T': {
    does: 'A glass touch panel that switches 4 circuits, each on its own.',
    how: `${CHANNEL} Each touch key has its own. Dimming works through a Layer Dimmer module.`,
    dg: touch(4, 0, false),
    goodFor: ['Bedrooms and studies', 'Walls with room for a 2M box'],
    need: toqNeed,
  },
  'TOQ 8T': {
    does: 'A glass touch panel that switches 8 circuits, each on its own.',
    how: `${CHANNEL} Each touch key has its own. Dimming works through a Layer Dimmer module.`,
    dg: touch(8, 0, false),
    goodFor: ['Living rooms with many light circuits', 'The main switch point of a room'],
    need: toqNeed,
  },
  'TOQ 10T': {
    does: 'A glass touch panel that switches 10 circuits, each on its own.',
    how: `${CHANNEL} Each of the 10 touch keys has its own, and each key can switch a load or run a scene.`,
    dg: touch(10, 0, false),
    goodFor: ['Large living and dining rooms', 'Open-plan spaces with many circuits'],
    need: toqNeed,
  },
  'TOQ 4T+1S': {
    does: 'A glass touch panel with 4 touch keys, a 6 A socket and USB-C and USB-A charging.',
    how: `${CHANNEL} Each touch key has its own. The socket and USB ports sit in the same panel.`,
    dg: touch(4, 0, true, { socketState: '6 A, with USB-C and USB-A' }),
    goodFor: ['Bedsides and desks', 'Kitchen counters'],
    need: toqNeed,
  },
  'TOQ 8T+1S': {
    does: 'A glass touch panel with 8 touch keys and a 6 A socket.',
    how: `${CHANNEL} Each touch key has its own. Dimming works through a Layer Dimmer module.`,
    dg: touch(8, 0, true, { socketState: '6 A, in the same glass' }),
    goodFor: ['Living rooms with a plug point by the switches', 'Bedrooms with many light circuits'],
    need: toqNeed,
  },
  'TOQ 10T+3S': {
    does: 'A glass touch panel with 10 touch keys and sockets in the same glass.',
    how: `${CHANNEL} Each touch key has its own. Each socket is rated 6 A.`,
    dg: touch(10, 0, true, { socketLabel: 'Sockets', socketState: '6 A each' }),
    goodFor: ['Large living rooms and home offices', 'Walls with room for a 12M box'],
    need: toqNeed,
  },
  'TOQ 4T+2F': {
    does: 'A glass touch panel with 4 touch keys and 2 fan channels, for ceiling fans up to 120 W each.',
    how: `${CHANNEL} The 4 touch keys switch lights; the fan channels control the fans.`,
    dg: touch(4, 2, false, { fanState: '2 fan channels, up to 120 W each' }),
    goodFor: ['Bedrooms and living rooms with 2 ceiling fans'],
    need: toqNeed,
  },
  'TOQ 8T+1F': {
    does: 'A glass touch panel with 8 touch keys and a fan channel with speed and on and off.',
    how: `${CHANNEL} The 8 touch keys switch lights; the fan channel works separately, for speed and on and off.`,
    dg: touch(8, 1, false, { fanState: 'Speed and on and off, up to 120 W' }),
    goodFor: ['Living rooms with a ceiling fan and many light circuits'],
    need: toqNeed,
  },
  'TOQ 4T+2F+1S': {
    does: 'A glass touch panel with 4 touch keys, 2 fan channels and a 6 A socket.',
    how: `${CHANNEL} Lights, fans and a plug point are all in the same glass panel.`,
    dg: touch(4, 2, true, { fanState: '2 fan channels, up to 120 W each', socketState: '6 A' }),
    goodFor: ['Bedrooms that need lights, fans and a plug point by the bed'],
    need: toqNeed,
  },

  // --- Interface -----------------------------------------------------------------------------------
  'Interface 10': {
    does: 'A 10-inch wall touchscreen that shows every room and scene, with a camera and a doorbell intercom.',
    how: 'Zigbee and Bluetooth are built in, so it runs your devices from the screen. It does not switch power itself.',
    dg: { wide: true, caption: '10-inch touchscreen', via: 'Zigbee', devices: [{ icon: 'lamp', label: 'Lights', state: 'Switch and dim' }, { icon: 'curtain', label: 'Curtains', state: 'Open and close' }, { icon: 'ac', label: 'AC', state: 'Set the temperature' }], extras: [['bell', 'Doorbell intercom'], ['camera', 'Camera']] },
    goodFor: ['By the main door', 'Living rooms and kitchens', 'Seeing who is at the door'],
    need: ['Wi-Fi', 'Power: a live and neutral wire, or USB-C', 'Smart devices for it to run'],
  },
  'Interface 4': {
    does: 'A 4-inch wall touchscreen for scenes, devices and automations, with Alexa built in.',
    how: 'It has a Zigbee gateway built in and joins your Wi-Fi. It does not switch power itself.',
    dg: { wide: false, caption: '4-inch touchscreen', via: 'Zigbee', devices: [{ icon: 'lamp', label: 'Lights', state: 'Switch and dim' }, { icon: 'curtain', label: 'Curtains', state: 'Open and close' }, { icon: 'ac', label: 'AC', state: 'Set the temperature' }], extras: [['mic', 'Alexa built in'], ['phone', 'App control too']] },
    goodFor: ['Bedrooms and studies', 'Beside TAC switches, at the same square size'],
    need: ['Wi-Fi', 'Smart devices for it to run'],
  },
  'Interface Scene': {
    does: 'A wireless scene controller with 4 buttons; a press, a double press or a long press can each run a scene.',
    how: 'That is up to 12 scenes from 4 buttons. It has no relay: it tells the hub, and the hub runs the scene.',
    dg: { buttons: ['Morning', 'Leaving', 'Movie', 'Good night'], cols: 2, pressed: 3, caption: 'Press, double press or long press', via: 'Over Zigbee', devices: GOOD_NIGHT },
    wireless: true,
    goodFor: ['Bedsides and sofas', 'Finished walls and rented homes'],
    need: ['Core, the hub, to run the scenes', 'A CR2430 battery'],
  },

  // --- Layer ---------------------------------------------------------------------------------------
  'Layer Relay 1': {
    does: 'Makes the switch you already have smart, for a light or fan circuit.',
    how: 'It fits in the box behind your switch, or on a DIN rail in the panel. Your switch keeps working, and the app, voice and schedules work too.',
    dg: { control: { rocker: 1 }, module: ['Layer Relay 1', 'behind the switch'], outputs: [{ icon: 'lamp', label: 'Light or fan', state: 'On', on: true }], app: APP, channelTag: 'Channel' },
    goodFor: ['Finished homes where the switchboards stay as they are', 'Lights and fans on the switches you have'],
    need: ['Core, the hub', 'An electrician', 'An external contactor for loads above 4 A'],
  },
  'Layer Relay 2': {
    does: 'Makes 2 existing switches smart from the same module, each circuit switching on its own.',
    how: `${CHANNEL} Layer Relay 2 has 2 independent channels: the light can be on while the fan is off. It is not a dimmer.`,
    dg: { control: { rocker: 2 }, module: ['Layer Relay 2', 'behind the switches'], outputs: [{ icon: 'lamp', label: 'Ceiling light', state: 'On', on: true }, { icon: 'fan', label: 'Fan', state: 'Off' }], app: APP, channelTag: 'Channel' },
    goodFor: ['A light and a fan on the same switchboard', 'Finished homes'],
    need: ['Core, the hub', 'An electrician', 'An external contactor for heavier loads'],
  },
  'Layer Relay 1 HL': {
    does: 'A heavy-duty module for a geyser, a pump or another high-power load, rated 40 A.',
    how: 'It fits in a flush box or on a DIN rail. Cable sizing and circuit protection must suit the load.',
    dg: { control: { rocker: 1 }, module: ['Layer Relay 1 HL', 'heavy load'], outputs: [{ icon: 'geyser', label: 'Geyser or pump', state: 'On, on a schedule', on: true }], app: APP, channelTag: 'Channel' },
    goodFor: ['Geysers and water pumps', 'Heaters and other high-power loads'],
    need: ['Correctly sized cable and circuit protection', 'A qualified electrician', 'Core, the hub'],
  },
  'Layer Dimmer 1': {
    does: 'Dims a mains light from the switch you already have.',
    how: 'Phase-cut dimming, leading or trailing edge. The light and its driver must both be dimmable. It is not a 0–10 V controller and does not work as a plain on and off relay.',
    dg: { control: { rocker: 1 }, module: ['Layer Dimmer 1', 'phase-cut'], outputs: [{ icon: 'lamp', label: 'Dimmable light', state: 'Dimmed', on: true }], app: APP },
    goodFor: ['Living and dining room downlights', 'Bedrooms in the evening'],
    need: ['Dimmable lights and drivers', 'Core, the hub', 'An electrician'],
  },
  'Layer Dimmer 2': {
    does: 'Dims 2 lighting circuits from the same module, each on its own.',
    how: 'Each channel dims its own circuit, so the cove can be low while the ceiling light is bright. Phase-cut, leading or trailing edge; dimmable fixtures and drivers only.',
    dg: { control: { rocker: 2 }, module: ['Layer Dimmer 2', 'phase-cut'], outputs: [{ icon: 'lamp', label: 'Ceiling light', state: 'Bright', on: true }, { icon: 'lamp', label: 'Cove light', state: 'Low', on: true }], app: APP, channelTag: 'Channel' },
    goodFor: ['Rooms with a ceiling light and a cove', 'Dining rooms with 2 lighting circuits'],
    need: ['Dimmable lights and drivers', 'Core, the hub', 'An electrician'],
  },
  'Layer Dimmer Analog': {
    does: 'Sends a 0–10 V dimming signal to LED drivers that accept it.',
    how: 'It sits on a DIN rail in the electrical panel. It does not carry the lighting load: the driver powers the light, and the module tells it how bright to be.',
    dg: { id: 'analog', chain: { from: 'Mains', driver: 'LED driver', ctl: ['Dimmer Analog', 'in the panel'], signal: '0–10 V signal', to: 'Light' } },
    goodFor: ['Architectural lighting on 0–10 V drivers', 'Linear and panel lights'],
    need: ['0–10 V dimmable LED drivers', 'Space on a DIN rail in the panel', 'Core, the hub'],
  },
  'Layer Shutter': {
    does: 'Runs a motorised curtain, blind or shutter up, down and stop, from your switch or the app.',
    how: 'The up and down outputs are interlocked, so the motor is never driven both ways at once. For AC motors only; not for DC motors or lights.',
    dg: { module: ['Layer Shutter', 'up, stop, down'], up: 'Up', down: 'Down', interlock: 'Interlocked: never both at once', motor: 'AC motor', curtain: 'Curtain or blind' },
    goodFor: ['Motorised curtains in finished homes', 'Roller blinds and shutters'],
    need: ['An AC curtain, blind or shutter motor', 'Core, the hub', 'An electrician'],
  },

  // --- Lume ----------------------------------------------------------------------------------------
  'Lume CV Dim': {
    does: 'Dims a fixed-colour LED strip from full brightness down to a glow.',
    how: 'A 12 V or 24 V power supply feeds Lume, and Lume feeds the strip. Brightness goes from 0 to 100%.',
    dg: { psu: ['Power supply', '12 V or 24 V DC'], mains: 'Mains', ctl: ['Lume CV Dim', 'controller'], outputs: ['Brightness'], to: 'Fixed-colour strip', toSub: '0–100%' },
    goodFor: ['Cove lights', 'Shelves, wardrobes and under-cabinet strips'],
    need: ['A 12 V or 24 V DC power supply matched to the strip', 'A fixed-colour, constant-voltage strip'],
  },
  'Lume CV RGB+': {
    does: 'Runs a colour LED strip with tunable white: colours, or white from warm to cool.',
    how: 'It has 5 outputs: red, green, blue, cool white and warm white. A 12 V or 24 V supply feeds it.',
    dg: { psu: ['Power supply', '12 V or 24 V DC'], mains: 'Mains', ctl: ['Lume CV RGB+', 'controller'], outputs: ['R', 'G', 'B', 'CW', 'WW'], to: 'RGB+CCT strip', toSub: 'Colour and tunable white' },
    goodFor: ['Media rooms and bars', 'Coves that change from white to colour'],
    need: ['A 12 V or 24 V DC power supply matched to the strip', 'An RGB+CCT constant-voltage strip'],
  },
  'Lume CC-CCT': {
    does: 'Sets the brightness and colour temperature of constant-current tunable-white fixtures.',
    how: 'Constant-voltage (CV) strips run from a fixed-voltage supply. Constant-current (CC) fixtures need a controller that sets the current instead, which is what Lume CC-CCT does. It is not for CV strips.',
    dg: { app: 'App, voice and scenes', ctl: ['Lume CC-CCT', 'controller'], outputs: ['WW', 'CW'], fixture: true, to: 'Tunable-white fixture', toSub: 'Warm to cool' },
    goodFor: ['Tunable-white downlights and panels', 'Bedrooms: warm at night, cool in the morning'],
    need: ['Constant-current LED fixtures matched to its rated output current', 'Space in a panel, or inside the fixture'],
  },

  // --- Reach ---------------------------------------------------------------------------------------
  'Reach IR': {
    does: 'Runs your AC, TV and set-top box from the app, by sending the infrared signals their remotes send.',
    how: 'Infrared needs a clear line of sight to each device. Reach IR joins your 2.4 GHz Wi-Fi. It does not support RF devices.',
    dg: { name: 'Reach IR', wifi: 'On your Wi-Fi', ir: 'Infrared: a clear line of sight', devices: [{ icon: 'ac', label: 'AC', state: 'Infrared' }, { icon: 'tv', label: 'TV and set-top box', state: 'Infrared' }] },
    goodFor: ['Bedrooms with an AC and a TV', 'ACs and TVs that came with a remote'],
    need: ['2.4 GHz Wi-Fi', 'A clear line of sight to each device', 'A 5 V 1 A USB power adapter'],
  },
  'Reach IR+': {
    does: 'Sends infrared and RF, so it also runs RF curtains, fans and switches, as well as the AC and TV.',
    how: 'Infrared needs a clear line of sight. RF does not.',
    dg: { name: 'Reach IR+', wifi: 'On your Wi-Fi', ir: 'Infrared: a clear line of sight', rf: 'RF: no line of sight needed', devices: [{ icon: 'ac', label: 'AC', state: 'Infrared' }, { icon: 'tv', label: 'TV or projector', state: 'Infrared' }, { icon: 'curtain', label: 'RF curtains', state: 'RF', rf: true }, { icon: 'fan', label: 'RF fans', state: 'RF', rf: true }] },
    goodFor: ['Homes with RF curtains or fans', 'Media rooms with a projector'],
    need: ['2.4 GHz Wi-Fi', 'A line of sight for the infrared devices', 'A 5 V 1 A USB power adapter'],
  },
  'Reach IR Pro': {
    does: 'Runs the AC and TV by infrared and shows the room temperature and humidity on its screen.',
    how: 'Its readings can start a routine: for example, the AC turns on when the room gets warm.',
    dg: { name: 'Reach IR Pro', wifi: 'On your Wi-Fi', screen: '°C %', ir: 'Infrared: a clear line of sight', devices: [{ icon: 'ac', label: 'AC', state: 'On when the room is warm' }, { icon: 'tv', label: 'TV', state: 'Infrared' }] },
    goodFor: ['Bedrooms and studies with an AC', 'Rooms where you want to see the temperature'],
    need: ['2.4 GHz Wi-Fi', 'A 5 V 1 A USB adapter, not included', 'A clear line of sight to each device'],
  },

  // --- Aware ---------------------------------------------------------------------------------------
  'Aware Motion': {
    does: 'Notices movement and measures the light level, so lights can come on only when it is dark.',
    how: 'A PIR sensor notices the warmth of a moving body across its cone. It may not notice someone sitting still; for that, use Aware Wave.',
    dg: { sensor: 'Aware Motion', cone: 'Range 8 m, 120°', moving: 'Walking: noticed', still: 'Sitting still: may be missed', dark: ['Light level', 'Lights can come on', 'only when it is dark'] },
    goodFor: ['Corridors, bathrooms and entrances', 'Night lights in passages'],
    need: ['Core, the hub', 'A CR2450 battery'],
  },
  'Aware Wave': {
    does: 'A radar presence sensor that notices people even when they sit still.',
    how: 'mmWave radar picks up small movements such as breathing or typing. A motion sensor would time out and switch the lights off; Wave keeps them on while someone is there.',
    dg: { ceiling: false, pir: { title: 'Motion sensor (PIR)', note: ['No movement: it times out,', 'and the lights go off'] }, radar: { title: 'Aware Wave (mmWave radar)', note: ['Breathing and typing are enough:', 'the lights stay on'] } },
    goodFor: ['Studies and reading corners', 'Living rooms', 'Spots with no mains wiring: flexible placement on a surface, a wall or the ceiling'],
    need: ['A 5 V 1 A USB power source', 'Core, the hub'],
  },
  'Aware Wave Pro': {
    does: 'A ceiling radar presence sensor, powered from the mains, that covers the room.',
    how: 'mmWave radar picks up small movements such as breathing or typing, so the lights stay on while someone sits still. It reaches 0.3 to 9 m.',
    dg: { ceiling: true, pir: { title: 'Motion sensor (PIR)', note: ['No movement: it times out,', 'and the lights go off'] }, radar: { title: 'Aware Wave Pro (mmWave radar)', note: ['Breathing and typing are enough:', 'the lights stay on'] } },
    goodFor: ['Living rooms and bedrooms', 'Home offices'],
    need: ['Mains wiring at the ceiling point', 'Core, the hub'],
  },
  'Aware Contact': {
    does: 'Tells the hub when a door or window opens or closes.',
    how: 'A magnet goes on the door and the sensor on the frame. When they move apart, the sensor reports open, and your scenes act on it.',
    dg: { sensor: 'Sensor on the frame', magnet: 'Magnet on the door', apart: 'Apart: open', actions: [{ icon: 'phone', label: 'Your phone', state: 'Main door opened' }, { icon: 'ac', label: 'AC', state: 'Off when the balcony opens' }] },
    goodFor: ['Main doors and balcony doors', 'Windows'],
    need: ['Core, the hub', 'A CR2032 battery'],
  },
  'Aware Vibration': {
    does: 'Sends an alert when a safe, a cabinet or a window is knocked or moved.',
    how: 'It notices vibration on the surface it is fixed to and reports it to the hub.',
    dg: { caption: 'Fixed to a safe or cabinet', via: 'Over Zigbee', alert: ['Your phone', 'The safe was moved'] },
    goodFor: ['Safes and cabinets', 'Windows'],
    need: ['Core, the hub', '2 AAA batteries'],
  },

  // --- Core ----------------------------------------------------------------------------------------
  'Core LAN': {
    does: 'The wired Zigbee hub: switches, sensors and modules connect to it, and it connects them to the app.',
    how: 'It plugs into your router with a network cable, and devices talk to it over Zigbee.',
    dg: { router: 'Your router', cable: 'Network cable', hub: ['Core LAN', 'Zigbee hub'], via: 'Zigbee', devices: [{ icon: 'plate', label: 'Switches and panels' }, { icon: 'sensor', label: 'Sensors' }, { icon: 'module', label: 'Modules' }] },
    goodFor: ['Homes that use the Smartify app and a voice assistant', 'Homes that do not need Apple Home'],
    need: ['A network port on your router', 'USB-C power, 5 V 2 A'],
  },
  'Core Matter': {
    does: 'The wired hub that also bridges your devices to Matter, so they work in Apple Home.',
    how: 'It plugs into your router with a cable. Zigbee devices connect to it, and it presents them to Matter apps and Apple Home.',
    dg: { router: 'Your router', cable: 'Network cable', hub: ['Core Matter', 'Zigbee and Matter'], via: 'Zigbee', bridge: 'Apple Home, Matter', devices: [{ icon: 'plate', label: 'Switches and panels' }, { icon: 'sensor', label: 'Sensors' }, { icon: 'module', label: 'Modules' }] },
    goodFor: ['Homes that use Apple Home', 'Homes with Matter devices'],
    need: ['A network port on your router', 'USB-C power, 5 V 1 A'],
  },
  Convergia: {
    does: 'A local automation gateway that brings KNX, Zigbee, Wi-Fi, Matter and LAN devices, AV systems and IP cameras into the same system.',
    how: 'The rules run on the gateway in your home, not on a cloud server. You use it from a web dashboard and on your phone.',
    dg: { hub: ['Convergia', 'runs locally'], systems: ['KNX', 'Zigbee', 'Wi-Fi', 'Matter', 'LAN/IP', 'AV systems', 'IP cameras'] },
    goodFor: ['Large homes with KNX or AV systems', 'Homes that want cameras in their automations'],
    need: ['Installation by a qualified integrator is recommended'],
  },
  'Core VRV': {
    does: 'Connects a central VRV or VRF air-conditioning system to the hub, so its indoor units work from the app.',
    how: 'It is wired to the system’s VRF communication port (X, Y) and talks to the hub over Zigbee. It does not switch power.',
    dg: { hubLabel: ['Core', 'the hub'], via: 'Zigbee', gateway: ['Core VRV', 'gateway'], port: 'X, Y port', outdoor: 'VRV or VRF system', indoor: 'Indoor units' },
    goodFor: ['Homes with central air-conditioning'],
    need: ['A compatible VRV or VRF system, checked before installation', 'Core, the hub', 'Its external power adapter'],
  },
  'Core DALI': {
    does: 'Connects DALI lighting to the hub, for dimming, groups, scenes and tunable white.',
    how: 'It sits on a DIN rail and talks to the DALI drivers over the 2-wire DALI bus. It does not power the lights.',
    dg: { hubLabel: ['Core', 'the hub'], via: 'Zigbee', gateway: ['Core DALI', 'on a DIN rail'], bus: 'DALI bus', driver: 'Driver', count: 'Up to 64 DALI devices' },
    goodFor: ['Homes with architectural DALI lighting'],
    need: ['An existing DALI installation', '24 V DC power', 'Core, the hub'],
  },
};
