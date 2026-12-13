// Copy for the dealer and installer edition (owner, 2026-11-29): technical, dense, no fluff. Same rule as copy.mjs:
// plain and direct, no counting slogans, no superlatives, no questions or exclamations. No price of any kind.
// Every figure comes from products.json or facts.json. Anything not yet confirmed is listed in PENDING below: it prints
// "Confirming" in a draft, is left out of a final build, and holds a --final build until it is confirmed.

export const EDITION = 'Technical catalogue 2026–27';
export const REF = 'CAT-D';

// The cover: a composed wall vignette on the right half (rooms/dealer-cover.jpg, real renders in a generated room).
export const COVER = {
  label: 'For installers and dealers · 2026–27', title: ['Plan, install', 'and hand over', 'a Smartify home'], sub: 'The full range, with wiring, back-box sizes and specifications.',
  photo: 'dealer-cover',
};

// Things the dealer book prints as "Confirming". Not facts.json rows: the customer book never prints them.
export const PENDING = {
  range_per_hop: 'Zigbee range per hop indoors',
  core_lan_devices: 'devices per Core LAN',
  offline: 'what works without the internet',
  third_party: 'tested third-party Zigbee devices and hubs',
  bldc: 'BLDC fans',
  geyser_max: 'largest geyser and pump per product',
  curtain_limits: 'curtain weight and track length',
  training: 'dealer training',
  api: 'an API for partner systems',
  response_time: 'support response time',
  box_missing: 'back box where the data has none',
  dims_missing: 'dimensions where the data has none',
  support_route: 'how dealers raise a support request',
  spares: 'where spares are held',
  turnaround: 'service turnaround',
  lume: 'Lume network, output per channel and strip length',
};

export const CONTENTS = {
  label: 'Contents',
  title: 'In this catalogue',
  thumbs: { core: 'Core Matter', tac: 'TAC 6+', toq: 'TOQ 10T', interface: 'Interface 10', layer: 'Layer Relay 1', lume: 'Lume CV RGB+', reach: 'Reach IR', aware: 'Aware Wave Pro' },
  icons: { system: 'network', protocols: 'link', integrations: 'plug', choosing: 'bolt', electrician: 'wrench', boxes: 'box', setup: 'phone', specs: 'table', partner: 'store', portal: 'cart', support: 'shield', back: 'chat' },
  chapters: [
    ['system', 'The system', 'Architecture, mesh coverage, choosing a Core'],
    ['protocols', 'Protocols and ecosystems', 'Zigbee, Matter, Alexa, Google Home, Apple Home'],
    ['integrations', 'Integrations', 'Home Assistant, KNX, VRV, DALI, IR and RF'],
    ['choosing', 'Choosing the right module', 'Load type to product'],
    ['electrician', 'Before the electrician leaves', 'Wiring-stage checklist'],
    ['boxes', 'Back boxes and dimensions', 'Every wall product, for site surveys'],
    ['setup', 'Setting up a project', 'Pairing, rooms, scenes, voice'],
    ['core', 'Core', 'Gateways'],
    ['tac', 'TAC', 'Tactile switches'],
    ['toq', 'TOQ', 'Glass touch panels'],
    ['interface', 'Interface', 'Touchscreens and scene controllers'],
    ['layer', 'Layer', 'Modules behind existing switches'],
    ['lume', 'Lume', 'LED strip controllers'],
    ['reach', 'Reach', 'IR and RF blasters'],
    ['aware', 'Aware', 'Sensors'],
    ['specs', 'Specification tables', 'Every product, by range'],
    ['support', 'Warranty and support', 'Warranty and who to contact'],
    ['partner', 'Partner programme', 'Ordering, demo kits, services'],
    ['portal', 'How the Business portal works', 'Plans, quantity pricing, delivery'],
    ['back', 'Get dealer prices', 'Sign up on the Smartify Business portal'],
  ],
};

// The architecture, layer by layer (owner, 2026-11-29): four bands, top to bottom, arrows only between neighbours.
export const SYSTEM = {
  label: 'The system',
  title: 'The architecture, layer by layer',
  lede: 'A Smartify project has four layers. Devices talk Zigbee 3.0 to a Core; the Core sits on the home network and connects them to the app and to voice assistants.',
  layers: {
    control: { label: 'Control', sub: 'How people use it' },
    network: { label: 'Network', sub: 'The home router' },
    hub: { label: 'Hub', sub: 'Core gateways' },
    devices: { label: 'Devices', sub: 'Zigbee 3.0 and Wi-Fi' },
  },
  control: [['phone', 'Smartify app', 'At home and away'], ['amazonalexa', 'Alexa', 'Voice'], ['googlehome', 'Google Home', 'Voice'], ['apple', 'Apple Home', 'Through Core Matter'], ['matter', 'Matter apps', 'Through Core Matter']],
  router: ['Home router', 'LAN cable to each Core; Wi-Fi for Reach, Interface and phones'],
  internet: 'Internet is used for the app away from home and for Alexa and Google Home.',
  core: { title: 'A Core for each area', choice: ['Core LAN', 'Core Matter'], or: 'or', note: 'Core Matter adds Apple Home and Matter. Devices stay the same.' },
  optional: { title: 'Optional, joins a Core', items: [['Core VRV', 'Central AC, VRV and VRF'], ['Core DALI', 'DALI lighting']] },
  premise: { title: 'On-premise option', items: [['Convergia', 'KNX, AV systems, IP cameras']] },
  mesh: { title: 'Zigbee 3.0 mesh', mains: 'Mains powered: repeat the signal', battery: 'Battery powered: do not repeat',
    mainsItems: ['TAC 6+', 'TOQ 10T', 'Layer Relay 1', 'Aware Wave Pro'], batteryItems: ['Aware Motion', 'Aware Contact', 'Aware Vibration', 'TAC SS', 'Interface Scene'] },
  wifi: { title: 'Wi-Fi devices', note: 'Interface 10 and 4 also carry a Zigbee gateway.', items: ['Reach IR', 'Reach IR+', 'Reach IR Pro', 'Interface 10', 'Interface 4'] },
  links: { control: 'App and voice', network: 'LAN cable to the Core; Wi-Fi devices join the router directly', hub: 'Zigbee 3.0' },
};

// How the mesh covers a home: a drawn floor plan and the planning rules.
export const MESH = {
  label: 'The system',
  title: 'How the mesh covers a home',
  lede: 'Each floor gets its own Core. Mains-powered devices pass the signal on, so coverage grows with every switch; battery sensors link to the nearest of them.',
  plan: {
    floors: ['Ground floor', 'First floor'],
    core: 'Core', repeater: 'Mains device, repeats', sensor: 'Battery sensor', hop: 'Zigbee link', wall: 'Brick and RCC walls shorten each hop',
  },
  rulesLabel: 'Planning rules',
  rules: [
    ['home', 'Coverage', 'fact:hub_coverage'],
    ['cpu', 'Devices per Core', 'devices'],
    ['network', 'Mesh', 'Mains-powered devices repeat the signal; battery sensors and battery scene switches do not.'],
    ['radio', 'Range per hop', 'pending:range_per_hop'],
    ['layers', 'Walls', 'Brick and RCC walls shorten the range between devices.'],
    ['wifi', 'Radio channel', 'Gateways scan for a clear Zigbee channel automatically.'],
    ['shield', 'Local and cloud', 'fact:local_only'],
    ['flash', 'Without the internet', 'offline'],
    ['strip', 'Lume network', 'lume'],
  ],
};

export const CORES = {
  label: 'The system',
  title: 'Which Core for which project',
  lede: 'Every project needs a Core. Choose it by what the home has to talk to. Devices stay the same whichever Core you choose.',
  head: ['Core', 'Choose it for', 'Connects', 'Devices', 'Power', 'Mounting', 'Size'],
  rows: {
    'Core LAN': 'Zigbee homes controlled from the Smartify app, Alexa and Google Home',
    'Core Matter': 'Homes that use Apple Home or other Matter apps',
    Convergia: 'Larger projects with KNX, AV systems or IP cameras, run on-premise',
    'Core VRV': 'Central air conditioning (VRV and VRF) on the same app',
    'Core DALI': 'Existing DALI lighting on the same app',
  },
  note: 'Core VRV and Core DALI join the Zigbee mesh of a Core LAN or Core Matter. Check the VRV/VRF system is compatible before installation.',
};

export const PROTOCOLS = {
  label: 'Protocols and ecosystems',
  title: 'What each range works with',
  lede: 'All Smartify switches, panels, modules and sensors are native Zigbee 3.0. Reach IR blasters use Wi-Fi. Matter and Apple Home come through Core Matter; the devices stay the same.',
  head: ['Range', 'Network', 'Matter', 'Alexa', 'Google Home', 'Apple Home', 'Home Assistant'],
  via: 'Through Core Matter',
  selfHosted: 'Self-hosted',
  data: 'Yes',
  none: '–',
  thirdParty: 'Tested third-party combinations',
  mixing: 'Mixing brands',
};

export const INTEGRATIONS = {
  label: 'Integrations',
  title: 'Integrations',
  lede: 'What connects to a Smartify project, and through which product. Figures and limits are on each product page.',
  head: ['Integration', 'Through', 'What it covers', 'Notes'],
  rows: [
    { name: 'Amazon Alexa', logo: 'amazonalexa', product: 'Core LAN', through: 'Core', covers: 'Voice control of each device whose page shows the Alexa logo', notes: 'Interface 4 has Alexa built in.' },
    { name: 'Google Home', logo: 'googlehome', product: 'Core LAN', through: 'Core', covers: 'Voice control of each device whose page shows the Google Home logo', notes: '' },
    { name: 'Apple Home', logo: 'apple', product: 'Core Matter', through: 'Core Matter', covers: 'Zigbee devices on Core Matter, presented to Apple Home', fact: 'matter' },
    { name: 'Matter', mark: 'Matter', product: 'Core Matter', through: 'Core Matter', covers: 'Matter apps and controllers', notes: 'Core Matter bridges Zigbee to Matter.' },
    { name: 'Home Assistant', logo: 'homeassistant', product: null, through: 'Your own hardware', covers: 'Self-hosting the whole home', fact: 'self_hosting', extra: 'Layer modules list Home Assistant as native.' },
    { name: 'KNX, AV systems and IP cameras', mark: 'KNX', product: 'Convergia', through: 'Convergia', covers: 'On-premise rules across KNX, Zigbee, Wi-Fi, Matter and LAN/IP', notes: 'Qualified integrator installation recommended.' },
    { name: 'VRV and VRF central AC', icon: 'ac', product: 'Core VRV', through: 'Core VRV', covers: 'Indoor units of the central system, on the app', notes: 'Confirm the system is compatible before installation.' },
    { name: 'DALI lighting', mark: 'DALI', product: 'Core DALI', through: 'Core DALI', covers: 'DALI drivers on an existing 2-wire bus', notes: 'Up to 64 devices per Core DALI.' },
    { name: 'IR and RF devices', icon: 'radio', product: 'Reach IR+', through: 'Reach IR, IR+, IR Pro', covers: 'ACs and TVs by IR; RF curtains and fans on Reach IR+', notes: 'IR needs line of sight; RF does not.' },
    { name: 'Third-party Zigbee devices', icon: 'network', product: 'Core LAN', through: 'Core', covers: '', pending: 'third_party' },
  ],
};

export const CHOOSING = {
  label: 'Choosing the right module',
  title: 'Load type to product',
  lede: 'Pick the product by the load it switches. Ratings are from the product data.',
  head: ['Load', 'Products', 'Rating', 'Notes'],
  rows: [
    { load: 'Lights, on and off', icon: 'bulb', products: ['TAC 1', 'TOQ 4T', 'Layer Relay 1', 'Layer Relay 2'], rating: ['TAC 1', 'Load'], note: 'Above the direct-load rating, switch through a contactor or SSR.' },
    { load: 'Dimmable mains LED (phase-cut)', icon: 'dimmer', products: ['Layer Dimmer 1', 'Layer Dimmer 2'], rating: ['Layer Dimmer 1', 'Load'], note: 'Dimmable LED drivers only, leading or trailing edge.' },
    { load: '0–10 V LED drivers', icon: 'driver', products: ['Layer Dimmer Analog'], rating: ['Layer Dimmer Analog', 'Output'], note: 'DIN rail in the panel. Sends the control signal; the driver carries the load.' },
    { load: 'DALI lighting', icon: 'dali', products: ['Core DALI'], rating: ['Core DALI', 'Channels'], note: 'Needs an existing DALI bus.' },
    { load: 'CV strip, fixed colour', icon: 'strip', products: ['Lume CV Dim'], rating: ['Lume CV Dim', 'Load'], note: '12 V or 24 V CV power supply.' },
    { load: 'CV strip, RGB and tunable white', icon: 'rgb', products: ['Lume CV RGB+'], rating: ['Lume CV RGB+', 'Load'], note: '12 V or 24 V CV power supply.' },
    { load: 'CC tunable white', icon: 'tunable', products: ['Lume CC-CCT'], rating: ['Lume CC-CCT', 'Load'], note: 'Constant-current loads only, matched to the output current.' },
    { load: 'Ceiling fans', icon: 'fan', products: ['TAC F', 'TOQ 4T+2F', 'TOQ 8T+1F'], rating: ['TOQ 4T+2F', 'Fan channel'], note: 'TAC F is a non-smart regulator, 150 W maximum. BLDC fans:', pending: 'bldc' },
    { load: 'Geysers and pumps', icon: 'heater', products: ['TAC HL', 'Layer Relay 1 HL'], rating: ['Layer Relay 1 HL', 'Load'], note: 'Dedicated circuit, cable sizing and protection. Largest geyser and pump:', pending: 'geyser_max' },
    { load: 'AC curtain and blind motors', icon: 'curtain', products: ['TAC SH', 'Layer Shutter'], rating: ['Layer Shutter', 'Load'], note: 'AC motors only, not DC. Curtain weight and track:', pending: 'curtain_limits' },
    { load: 'Sockets', icon: 'plug', products: ['TAC S', 'TOQ 4T+1S'], rating: ['TOQ 4T+1S', 'Socket'], note: 'TAC S is switched by a TAC load channel or a Layer relay.' },
    { load: 'ACs and TVs', icon: 'tv', products: ['Reach IR', 'Reach IR+', 'Reach IR Pro'], rating: ['Reach IR', 'Infrared range'], note: 'IR needs line of sight to the AC or TV.' },
    { load: 'Central VRV and VRF', icon: 'ac', products: ['Core VRV'], rating: null, note: 'Wired to the VRF communication port (X, Y). Confirm compatibility first.' },
  ],
};

export const ELECTRICIAN = {
  label: 'Before the electrician leaves',
  title: 'Plan these at the wiring stage',
  lede: 'Most problems on site start at the wiring stage. These are cheap to get right before the walls close.',
  items: [
    { icon: 'bolt', title: 'Run a neutral to every switch box', body: 'Many switch boxes in India carry only the live wire. A neutral is cheap to run now and costly later. Smartify does not use no-neutral modules: they cause LED glow and flicker.', pendingLabel: 'Neutral per model', pending: 'neutral' },
    { icon: 'box', title: 'Size and depth of the back box', body: 'TAC takes an 86 mm, 2M or 2/3/4-gang GI box at least 50 mm deep; TAC 6+ needs 3 inches. TOQ is sized by module count, from 2M to 12M; it goes 37.1 mm behind the wall, so a standard GI box depth works. Every wall product is on the back-box page.' },
    { icon: 'shield', title: 'Metal back boxes', body: 'Metal back boxes are fine, unless the device is fully enclosed in metal.' },
    { icon: 'flash', title: 'LED switch-on surge', body: 'LED drivers draw a high surge at switch-on, so the LED rating matters more than the amp rating. Loads above 4 A go through a contactor or SSR.' },
    { icon: 'heater', title: 'A dedicated circuit for geysers', body: 'A geyser of about 3 kW draws about 16 A. Give it its own circuit, with cable sizing and protection for the load, and switch it with a heavy-load product.' },
    { icon: 'sun', title: 'Dimmable drivers for dimmers', body: 'Phase-cut dimmers need dimmable LED drivers, leading or trailing edge. 0–10 V drivers use Layer Dimmer Analog.' },
    { icon: 'network', title: 'A network point for each Core', body: 'Core LAN and Core Matter connect to the router by cable. Plan a Core for every 1,000 sq ft on each floor, each with a LAN point and power.' },
    { icon: 'sensor', title: 'Ceiling and panel feeds', body: 'Aware Wave Pro needs mains at the ceiling point. Layer Dimmer Analog and Core DALI go on a DIN rail. Core VRV runs from an external adapter; do not connect 220 V to it directly.' },
  ],
};

export const BOXES = {
  label: 'Back boxes and dimensions',
  title: 'Back boxes and dimensions',
  lede: 'Every wall product, for site surveys. Sizes come from the product data; TOQ shows the glass, width × height, and the furniture cut-out.',
  head: ['Product', 'Back box', 'Dimensions', 'Neutral'],
  families: ['tac', 'toq', 'interface', 'layer'],
  key: 'Back boxes, schematic: the TAC 86 box and the TOQ module sizes.',
};

export const SETUP = {
  label: 'Setting up a project',
  title: 'Setting up a project',
  lede: 'A project is set up in the Smartify app, on the Core. These are the stages; the details for each product are on its page.',
  steps: [
    ['network', 'Connect the Core', 'Wire each Core to the router by network cable and power it. Gateways pick a clear Zigbee channel automatically.'],
    ['home', 'Add devices, room by room', 'In the Smartify app, create the rooms, then add each switch, panel, module and sensor to the Core.'],
    ['clock', 'Scenes, schedules and automations', 'Set up scenes for the buttons, schedules by time of day and automations from sensors. Automations run on the Core in the home.'],
    ['voice', 'Voice assistants', 'Link Alexa and Google Home. Apple Home and other Matter apps connect through Core Matter.'],
  ],
  who: 'Who does what',
  facts: [['Commissioning', 'commissioning'], ['Installer account and handover', 'handover']],
  open: [['Dealer training', 'training'], ['API for partner systems', 'api']],
};

export const RANGES = {
  core: { lede: 'Gateways for the Zigbee 3.0 mesh. Core LAN and Core Matter sit on the wired LAN; Core Matter adds Matter and Apple Home. Convergia is an on-premise appliance for KNX, AV and IP cameras. Core VRV and Core DALI bridge central AC and DALI lighting into the mesh.', photo: 'router-shelf' },
  tac: { lede: 'Tactile switches on an 86 × 86 mm plate, for an 86 mm, 2M or 2/3/4-gang GI box; wired plates need a neutral. Smart ones use Zigbee 3.0; TAC F and TAC S are not smart. Load switches carry relays; scene switches carry none and trigger scenes on the Core. Above the direct-load rating, switch through a contactor or SSR.', photo: 'oak' },
  toq: { lede: 'Capacitive glass touch panels on Zigbee 3.0. A 10 A relay per channel with up to 4 A direct load recommended, fan channels of 120 W and sockets of 6 A. Sized by module count, from a 2M to a 12M box.', photo: 'toq-wall' },
  interface: { lede: 'Wall touchscreens and a scene controller. Interface 10 and Interface 4 run on Wi-Fi with a Zigbee gateway inside and switch no loads. Interface Scene is a battery Zigbee scene controller with no relay.', photo: 'dining' },
  layer: { lede: 'Zigbee 3.0 modules behind an existing switch, in the box or on a DIN rail: relays, phase-cut dimmers, a 0–10 V controller and a shutter module for AC curtain motors. Layer modules list Home Assistant as native.', photo: 'layer-switch-on' },
  lume: { lede: 'LED strip controllers for constant-voltage strips (12 V or 24 V) and constant-current tunable-white loads. Each needs a matched power supply or driver; none powers LEDs from the mains directly.', photo: 'cove-light' },
  reach: { lede: 'Wi-Fi 2.4 GHz blasters for ACs and TVs. Reach IR+ adds RF at 433/315 MHz for curtains and fans; Reach IR Pro adds a temperature and humidity display. IR needs line of sight; RF does not.', photo: 'reach-open' },
  aware: { lede: 'Zigbee 3.0 sensors: PIR motion with light level, mmWave presence on USB or ceiling mains, door and window contact, and vibration. Sensors switch no loads; they trigger automations on the Core.', photo: 'hallway' },
};
export const ORDER = ['core', 'tac', 'toq', 'interface', 'layer', 'lume', 'reach', 'aware'];
export const INDEX_LABEL = 'In this range';

export const PRODUCT = {
  features: 'At a glance',
  specs: 'Specifications',
  how: 'How it connects',
  notes: 'Wiring and load notes',
  needs: 'Needs',
  worksWith: 'Works with',
  finishes: 'Finishes',
  warranty: 'Warranty',
  backBox: 'Back box',
  dims: 'Dimensions',
  noBox: 'None: battery powered, no wiring',
  din: 'None: DIN rail in the panel',
  core: 'A Core gateway (Zigbee coordinator)',
  appleNote: 'Apple Home through Core Matter.',
  combos: 'Combinations',
};

export const APPENDIX = { label: 'Specification tables', title: 'Specification tables', more: 'Specification tables, continued', head: ['Product', 'Network', 'Channels', 'Load', 'Power', 'Back box', 'Dimensions', 'Mounting'] };

export const PARTNER = {
  label: 'Partner programme',
  order: {
    title: 'Prices, stock and ordering',
    lede: 'Dealer prices and stock are on the Smartify Business portal, for verified businesses. This catalogue carries no prices.',
    steps: [
      ['users', 'Sign up', 'Create an account on the Smartify Business portal.'],
      ['store', 'Tell us about your business', 'Your GSTIN and business address.'],
      ['shield', 'We verify your business', 'We check the details before access is given.'],
      ['cart', 'See prices and stock, and order', 'Dealer prices and stock show on the portal, and you order there.'],
    ],
    portalName: 'Smartify Business',
    cta: 'Sign up',
  },
  services: {
    title: 'Demo kits, experience centres and services',
    kits: 'Demo kits',
    kitPhotos: [['tac', 'TAC demo kit'], ['toq', 'TOQ demo kit']],
    centre: 'Experience centre setup and planning',
    centrePhoto: 'experience-centre',
    centreCaption: 'Illustration: a display wall with TAC, TOQ and Interface 10. The room is generated; the products are our real renders.',
    help: 'Services for partners',
    list: [['tools', 'Project execution support'], ['users', 'Leads'], ['chart', 'AI estimates'], ['badge', 'Branding support']],
    estimates: 'Estimates and quotes prepared with Smartify\'s estimate tools.',
  },
};

export const SUPPORT = {
  label: 'Warranty and support',
  title: 'Warranty and support',
  warranty: 'Warranty',
  contact: 'Who to contact',
  contactText: 'Smartify, on WhatsApp or by phone. Orders and account questions on the Smartify Business portal.',
  rows: [['Raising a support request', 'support_route'], ['Response time', 'response_time'], ['Spares', 'spares'], ['Turnaround', 'turnaround']],
};

// The Business portal, explained (owner, 2026-11-29). Plans, slabs and delivery come from facts.json; never a fee, a
// percentage, a slab quantity or a verification time.
export const PORTAL = {
  label: 'Partner programme',
  title: 'How the Business portal works',
  lede: 'Prices, stock, delivery and orders for verified businesses, on the same portal.',
  blocks: [['badge', 'Plans', 'portal_plans'], ['chart', 'Quantity-based pricing', 'portal_slabs'], ['clock', 'Stock and delivery', 'portal_delivery']],
  mock: { label: 'On each product', product: 'TOQ 10T', slabs: 'Quantity slabs', slabRows: ['Small quantity', 'Larger quantity', 'Project quantity'], unit: 'Unit price', lower: 'lower', lowest: 'lowest', stock: 'In stock', delivery: 'Estimated delivery', track: 'Order tracked on the portal', note: 'Drawn to explain the layout; not a screenshot.' },
};

export const BACK = {
  label: 'Smartify for partners',
  title: 'Get dealer prices',
  lede: 'Sign up on the Smartify Business portal to see prices and stock, and order.',
  button: 'Sign up',
  phone: '+91 79491 21212',
};

// Convergia, as a spread (owner, 2026-11-29): what it is and what it connects, then what it does. Everything from its
// products.json data, the convergia_dali fact, or facts already in the book.
export const CONVERGIA = {
  name: 'Convergia',
  label: 'Core · On-premise controller',
  lede: 'A locally hosted controller for larger homes and integrator projects. It unifies KNX wired systems with Zigbee, Wi-Fi, Matter and LAN/IP, brings AV systems and IP cameras into the same automations, and runs all automation logic locally, with no cloud dependency.',
  ring: [['badge', 'KNX'], ['fact', 'DALI'], ['logo', 'zigbee', 'Zigbee'], ['badge', 'Matter'], ['icon', 'wifi', 'Wi-Fi'], ['icon', 'network', 'LAN/IP'], ['icon', 'tv', 'AV systems'], ['icon', 'camera', 'IP cameras']],
  centre: 'Runs locally',
  ringLabel: 'What it brings together',
  does: {
    label: 'Core · On-premise controller',
    title: 'What Convergia does',
    blocks: [
      ['clock', 'Rule engine', 'Advanced rule-based automation: complex triggers, conditions and multi-step logic. All automation logic runs locally.'],
      ['phone', 'Interface', 'A web dashboard, and mobile access.'],
      ['link', 'Integrations', 'integrations'],
      ['box', 'Installation', 'A pre-configured appliance. Qualified integrator installation recommended.'],
    ],
    warn: 'Does not switch electrical loads. It is the central intelligence layer for the whole system.',
    vs: { title: 'Convergia or Core', core: ['Core LAN or Core Matter', 'Zigbee homes, from the app, Alexa and Google Home. Core Matter adds Apple Home and Matter.'], conv: ['Convergia', 'Projects with KNX, DALI, AV systems or IP cameras, or that need advanced rules, run on-premise.'] },
    specs: 'Specifications',
  },
};

// Product data reworded for print, only where it trips the copy rule or names an old product.
export const DATA_WORDING = [
  [/\bSingle-color\b/g, 'Fixed colour'],
  [/\bsingle-colou?r\b/g, 'fixed-colour'],
  [/\bSingle \/ double \/ long press per button\b/g, 'Short, double or long press per button'],
  [/\bsingle press, double press, and long press\b/g, 'short, double and long press'],
  [/\bSingle white lamp\b/g, 'White lamp'],
  [/\b([Aa]) single-(button|channel)\b/g, '$1 1-$2'],
  [/\bsingle-channel\b/g, '1-channel'],
  [/\ba single (?=[a-z])/g, 'a '],
  [/\btwo\b/g, '2'],
  [/\bthree\b/g, '3'],
  [/(\d),(\d{3})\b/g, '$1$2'],
  [/see IR\+RF Blaster/g, 'see Reach IR+'],
  [/ into a single interoperable platform/g, ' on a common platform'],
  [/^pre-configured/, 'Pre-configured'],
];

// Technical lines that state a figure still being confirmed: printed in this wording instead of the data's.
export const TECH_LINES = {
  // socket_count is pending: no count until it is confirmed.
  'TOQ 10T+3S': 'A 10-button Zigbee capacitive touch panel with integrated 6A utility sockets, for smart control across 10 channels and power outlets in the same panel.',
};
