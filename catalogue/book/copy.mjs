// Every customer-facing line in the book that is not product data. Owner's copy rule (2026-11-28):
// plain and direct, short sentences, no counting slogans ("One ...", "Two ..."), no superlatives,
// no rhetorical questions, no exclamation marks. Say what it does, what it needs and its limits.
// Facts come from smartify.in, the explainer script, or facts.json; anything unconfirmed is a fact row
// that prints "Confirming" in drafts.

export const EDITION = 'Catalogue 2026–27';

export const COVER = { title: ['Turn your whole home smart,', 'on open standards'], label: `Smartify Home · ${EDITION}` };

// Page 2: a quiet, abstract page about the home, on a full-bleed room. No product names and no brand name.
export const PROMISE = {
  photo: 'cove-light',
  title: 'Light, air and quiet, set the way you live.',
  lede: 'Lights, curtains, fans and AC answer to the wall, your phone and your voice. Built on open standards, so your home is not tied to a brand.',
};

// Contents: chapters and the page each starts on, computed from the assembled book (bookHtml).
export const CONTENTS = {
  label: 'Contents',
  // A small render beside each range chapter, by product name.
  thumbs: { tac: 'TAC 6+', toq: 'TOQ 10T', interface: 'Interface 10', layer: 'Layer Relay 1', lume: 'Lume CV RGB+', reach: 'Reach IR', aware: 'Aware Wave Pro', core: 'Core Matter' },
  title: 'In this catalogue',
  chapters: [
    ['scenes', 'Scenes', 'Morning, leaving home, movie night, good night'],
    ['tac', 'TAC', 'Switches'],
    ['toq', 'TOQ', 'Glass touch panels'],
    ['interface', 'Interface', 'Wall screens and scene controllers'],
    ['layer', 'Layer', 'Keep your switches'],
    ['lume', 'Dimming and Lume', 'Dimmers and LED strip control'],
    ['reach', 'Reach', 'AC and TV'],
    ['aware', 'Aware', 'Sensors'],
    ['how', 'How it works', 'How the parts connect, and why Zigbee and Matter'],
    ['core', 'Core', 'The hub'],
    ['privacy', 'Privacy and warranty', 'Local-only setup and the warranty'],
    ['specs', 'Specifications', 'Every product, side by side'],
    ['prices', 'Price list', 'Prices including GST'],
    ['back', 'Book a consultation', 'Message us on WhatsApp'],
  ],
  // Line icons for chapters that have no product thumbnail.
  icons: { scenes: 'scenes', how: 'network', privacy: 'shield', specs: 'table', prices: 'rupee', back: 'chat' },
};

// The short summary after the promise: a photo and a few plain lines. Local-only and warranty lines come from facts.json.
export const SUMMARY = {
  photo: 'in-short',
  label: 'In short',
  title: 'What you get with Smartify',
  works: 'Works with Alexa, Google Home and Apple Home. Apple Home works through Core Matter.',
  open: 'Built on Zigbee and Matter, open standards that many brands make devices for. Your home is not tied to any brand.',
};

// How it works, later in the book: a photo page, then the detail page.
export const HOW = {
  label: 'How it works',
  stackPhoto: ['foyer', 'TAC scene switch in Grey, by the door'],
  comparePhoto: ['living-evening', 'TOQ touch panel in Black, by the sofa'],
};

// The open stack: what each part does and how it connects. Lume shows only once its protocol is confirmed (lume_protocol).
export const STACK = {
  label: 'The open stack',
  title: 'How the parts connect',
  lede: 'Switches, panels, modules and sensors talk to Core, the hub, over Zigbee. Core connects them to the app and to your voice assistant.',
  parts: [
    ['TAC, TOQ, Layer and Aware', 'Switches, touch panels, modules and sensors. They talk to Core over Zigbee and form their own network, off your Wi-Fi.'],
    ['Core', 'The hub in your home, wired to your router. It connects your devices to the app, Alexa and Google Home.'],
    ['Core Matter', 'Core with Matter added. It presents your devices to Apple Home and other Matter apps. Your switches and devices stay the same.'],
    ['Interface', 'Wall screens and scene controllers. Interface Scene uses Zigbee. The touchscreens use Wi-Fi and Zigbee.'],
    ['Reach', 'IR blasters for the AC and TV. They use your Wi-Fi and work with Alexa and Google Home.'],
  ],
  dg: {
    devicesLabel: 'Smartify devices',
    devices: [['TAC', 'Switches'], ['TOQ', 'Touch panels'], ['Layer', 'Behind your switches'], ['Aware', 'Sensors']],
    lume: ['Lume', 'LED strips'],
    via: 'Zigbee',
    hub: ['Core', 'the hub in your home'],
    outs: ['The app', 'Alexa', 'Google Home'],
    matterLabel: 'With Core Matter',
    matterOuts: ['Apple Home', 'Matter apps'],
    reach: ['Reach', 'IR for AC and TV'],
    wifi: 'Wi-Fi',
    router: 'Your Wi-Fi router',
    reachTo: 'App, Alexa and Google Home',
  },
};

// Zigbee and Matter compared with Wi-Fi cloud panels. Every point is from the owner-approved explainer script.
export const COMPARE = {
  label: 'Open standards',
  title: 'Why we build on Zigbee and Matter',
  lede: 'Compared with Wi-Fi smart panels that run through the maker\'s cloud.',
  head: ['Zigbee and Matter, in a Smartify home', 'Wi-Fi panels that run through the maker\'s cloud'],
  rows: {
    network: ['Your Wi-Fi', 'Zigbee devices form their own network and stay off your Wi-Fi.', 'Every panel joins your Wi-Fi. A full home has many devices, and carrying them all strains the router. Devices can drop off.'],
    internet: ['The internet', 'They work through the maker\'s cloud. When the internet or the maker\'s app goes away, they stop being smart.'],
    brands: ['Brands', 'Zigbee and Matter are open standards. Many brands make devices for them. If a device fails, you replace that device, not the whole system.', 'Tied to the maker\'s devices and app.'],
  },
  offline: 'Without the internet',
  note: 'Wi-Fi is fine for a few gadgets, such as a smart plug. For a whole home, we use Zigbee.',
  choice: { label: 'Works with', body: 'Alexa and Google Home work through Core. Apple Home works through Core Matter. The switches and devices stay the same.' },
};

export const LIVING = { title: 'Room by room, or the whole home', body: 'Automate the living room now and the bedrooms later. Rooms you add join the same app.' };

// Scenes: what happens, and the products that make it happen (by name; missing products are skipped).
export const SCENES = [
  {
    id: 'morning', title: 'Good morning', photo: 'bedroom', tag: 'TAC scene switch in White, beside the bed', strip: 'kitchen',
    trigger: 'Press Morning on the switch by the bed, or let the scene run at the time you wake up.',
    happens: [['Curtains', 'The curtains open.'], ['Geyser', 'The geyser comes on.'], ['Speaker', 'The news starts on the speaker.']],
    used: [['TAC 6', 'Scene buttons with the names engraved'], ['TAC SH', 'Opens and closes the curtains'], ['TAC HL', 'Switches the geyser']],
  },
  {
    id: 'leaving', title: 'Leaving home', photo: 'foyer',
    trigger: 'Press Leaving on the switch by the door, or tap the scene in the app.',
    happens: [['Lights', 'Every light switches off.'], ['AC', 'The AC switches off.'], ['Curtains', 'The curtains close.']],
    used: [['TAC 6+', 'Lights and scenes on the same plate'], ['Reach IR', 'Switches the AC off by infrared'], ['TAC SH', 'Closes the curtains']],
  },
  {
    id: 'movie', title: 'Movie night', photo: 'living-evening',
    trigger: 'Touch the movie scene on the panel, or ask your voice assistant.',
    happens: [['Lights', 'The lights dim.'], ['AC', 'The AC sets itself to your temperature.'], ['TV', 'The TV comes on.']],
    used: [['TOQ 4T', 'Glass touch panel by the sofa'], ['Layer Dimmer 1', 'Dims the lights you already have'], ['Reach IR', 'Runs the AC and TV by infrared']],
  },
  {
    id: 'night', title: 'Good night', photo: 'bedroom-night',
    trigger: 'Press Good night on the switch by the bed, or ask your voice assistant.',
    happens: [['Lights', 'Lights across the home switch off.'], ['Curtains', 'The curtains close.'], ['Hallway', 'A low light comes on if someone gets up.']],
    used: [['TAC 6', 'Good night, engraved on the button'], ['Layer Shutter', 'Curtains, from the switch you have'], ['Aware Wave', 'Notices you, even when you are still']],
  },
];

export const TRIGGERS = {
  photo: 'scene-movie',
  label: 'Scenes',
  title: 'Start a scene from the wall, your phone, your voice or the clock',
  body: 'We set up your scenes when the system is installed. You can rename them, change them and add more in the app later.',
  ways: [
    ['wall', 'A button on the wall', 'Scene names are engraved on TAC buttons, so guests can see what each button does.'],
    ['phone', 'The app', 'Every room and scene, at home or away.'],
    ['voice', 'Your voice', 'Alexa, Google Home or Apple Home.'],
    ['clock', 'A time of day', 'Curtains that open at 7, a geyser that is hot before you wake.'],
    ['sensor', 'A sensor', 'Lights that come on as you walk in, and go off when the room is empty.'],
  ],
};

export const TAC = {
  photoTag: 'TAC scene switch in Gold, on light oak',
  label: 'Switches',
  lede: 'Buttons you press, on an 86 × 86 mm plate. Each button runs a light, a fan, a curtain or a scene.',
  cols: [
    'Scene names are engraved on the buttons, so everyone at home can see what each button does.',
    'TAC fits an 86 mm, 2M or 2/3/4-gang GI box, and wired plates need a neutral. Smart TAC switches work with Core, the app and voice; TAC F and TAC S are not smart.',
  ],
  finishTiles: [['tile-white', 'White', 'on pale stone'], ['tile-grey', 'Grey', 'on a white wall'], ['tile-gold', 'Gold', 'on light oak']],
  detail: 'The scene name is engraved on the button.',
  indexLabel: 'The TAC range',
  index: {
    'TAC 1': 'A light or fan circuit', 'TAC 2': '2 circuits', 'TAC 3': '3 circuits', 'TAC 4': '4 circuits',
    'TAC 6+': '4 circuits and 2 scenes', 'TAC 6': '6 scene buttons', 'TAC SS': 'Wireless scene buttons',
    'TAC HL': 'Geyser or pump', 'TAC F': 'Fan speed', 'TAC SH': 'Curtains and blinds', 'TAC K': 'Dimming dial', 'TAC S': '6 A socket',
  },
};

export const TOQ = {
  photoTag: 'TOQ touch panel in Black glass, above the sideboard',
  label: 'Touch panels',
  lede: 'A flat glass panel you touch. Lights, fans and scenes sit behind backlit icons.',
  cols: [
    'Panels marked F add fan speed. Panels marked S add a 6 A socket in the same glass.',
    'TOQ fits standard modular boxes, from 2M to 12M. It works with Core, the app and your voice assistant.',
  ],
  finishes: 'Glass in White or Black. Frame in Silver, Gold or Black.',
  indexLabel: 'The TOQ range',
};

export const INTERFACE = {
  photoTag: 'Interface 10 on the dining-room wall',
  label: 'Wall screens',
  lede: 'A touchscreen on the wall that shows every room and scene. Tap to set a scene or switch a light.',
  cols: [
    'Put it where you pass every day: by the main door, in the living room or the kitchen.',
    'Interface Scene is a wireless set of scene buttons. Fix it to a wall or carry it around the room.',
  ],
  indexLabel: 'The Interface range',
  index: { 'Interface 10': '10-inch screen, on the wall', 'Interface 4': '4-inch screen, on the wall', 'Interface Scene': 'Wireless scene buttons' },
};

// Retrofit: how a Layer module works behind the switches you have, and which module does which job.
export const LAYER = {
  photoTitle: 'Keep your switches',
  photoBody: 'A Layer module goes in the box behind this switchboard. The switches keep working. The app and your voice work too.',
  label: 'Layer · Retrofit',
  title: 'Keep your switches',
  lede: 'Layer makes the switches you already have smart. Nothing changes on the wall.',
  steps: [
    ['In the box', 'An electrician fits a Layer module in the box behind your switchboard.'],
    ['The switch stays', 'Your switch keeps working as it always has.'],
    ['App, voice and schedules', 'The same light or fan now also works from the app, your voice and schedules.'],
  ],
  // The lead visual: an exploded view of the switch with Layer Relay 1 in it, labelled in HTML.
  exploded: 'layer-exploded-relay-1',
  labels: { box: 'Wall box', module: 'Layer module', plate: 'Your switch plate' },
  note: 'Use Layer when the walls are finished and you want to keep your switchboards as they are.',
  diagram: {
    module: ['Layer module', 'In the box, behind the switch'],
    switch: ['Your switch', 'Stays on the wall, works as before'],
    power: ['Power in', 'From your electrical board'],
    light: 'Wire to the light',
    load: 'Light or fan',
    radio: 'App, voice and schedules, through the hub',
    wall: 'Wall',
    ceiling: 'Ceiling',
  },
  pick: {
    label: 'Layer · Retrofit',
    title: 'Which module for which job',
    body: 'Each module does a particular job. Tell us what is on the switch, and we choose the module.',
    head: ['For', 'Module', 'Handles', 'Size', 'Good to know'],
    rows: [
      ['A light or fan circuit', 'Layer Relay 1', 'Switches up to 4 A directly. Bigger loads need an external contactor.'],
      ['2 independent circuits', 'Layer Relay 2', '2 circuits from the same module. Each switches on its own.'],
      ['A geyser or a pump', 'Layer Relay 1 HL', 'Needs correctly sized cable and circuit protection, fitted by a qualified electrician.'],
      ['Dimmable lights', 'Layer Dimmer 1', 'Phase-cut, leading or trailing edge. Dimmable fixtures and drivers only.'],
      ['Dimmable lights, 2 circuits', 'Layer Dimmer 2', 'Each circuit dims on its own. Dimmable fixtures and drivers only.'],
      ['0–10 V LED drivers', 'Layer Dimmer Analog', 'Sits in the electrical panel and sends a control signal only. It does not carry the lighting load.'],
      ['A curtain or blind motor', 'Layer Shutter', 'Up, stop and down for AC motors. Not for DC motors.'],
    ],
    check: {
      label: 'Check before you buy',
      dimmable: ['Dimmable lights and drivers', 'For a Layer Dimmer, the light and its driver must both be dimmable. A non-dimmable driver will not dim.'],
      room: ['Where it fits', 'Most modules fit in the box behind the switch or on a DIN rail. Layer Dimmer Analog sits in the panel. Sizes are in the table.'],
      depth: 'Box depth needed',
      neutral: 'Neutral wire',
    },
  },
};

// Dimming: each kind of light needs the controller that matches it.
export const DIMMING = {
  photoTitle: 'Light that suits the hour',
  photoBody: 'Cove and shelf lights dim in the evening and change colour on colour strips. The controller sits out of sight.',
  label: 'Layer and Lume',
  title: 'Dimming and strip lights',
  lede: 'Lights dim in different ways, and each kind needs the controller made for it. Check which kind you have before you choose.',
  kinds: [
    {
      id: 'mains', title: 'Mains dimmable lights', what: 'Downlights and bulbs with a dimmable driver.',
      controller: 'Layer Dimmer 1 or Layer Dimmer 2, behind the switch. Phase-cut, leading or trailing edge. A non-dimmable driver will not dim.',
      chain: { from: 'Mains', ctl: ['Layer Dimmer', 'behind the switch'], to: 'Dimmable light' },
    },
    {
      id: 'analog', title: '0–10 V drivers', what: 'Common in offices and architectural lighting.',
      controller: 'Layer Dimmer Analog, in the electrical panel. It sends a 0–10 V signal to the driver and does not carry the lighting load.',
      chain: { from: 'Mains', driver: 'LED driver', ctl: ['Dimmer Analog', 'in the panel'], signal: '0–10 V signal', to: 'Light' },
    },
    {
      id: 'strip', title: 'LED strips', what: 'Strips run on 12 V or 24 V DC from a power supply.',
      controller: 'A Lume controller sits between the power supply and the strip.',
      chain: { from: 'Mains', psu: ['Power supply', '12 V or 24 V DC'], ctl: ['Lume', 'controller'], to: 'LED strip' },
    },
  ],
  app: 'App',
  appNote: 'Every controller takes commands from the app, your voice and scenes, through the hub.',
};

export const LUME = {
  label: 'Lume · LED strips',
  title: 'The Lume for your strip',
  lede: 'Lume sits between the power supply and the strip, out of sight. Choose it by the kind of strip or fixture.',
  items: [
    ['Lume CV Dim', 'Fixed-colour strips', 'Brightness from 0 to 100%. Needs a 12 V or 24 V DC supply matched to the strip.'],
    ['Lume CV RGB+', 'Colour strips with tunable white', 'Red, green and blue, plus cool white and warm white. Needs a 12 V or 24 V DC supply matched to the strip.'],
    ['Lume CC-CCT', 'Constant-current tunable-white fixtures', 'Warm to cool white, and brightness. Not for constant-voltage strips.'],
  ],
  gridLabel: 'Lume, concealed or in a panel',
  outputs: {
    'Lume CV Dim': { outs: ['Brightness'], to: 'Fixed-colour strip' },
    'Lume CV RGB+': { outs: ['R', 'G', 'B', 'CW', 'WW'], to: 'RGB+CCT strip' },
    'Lume CC-CCT': { outs: ['WW', 'CW'], to: 'CC fixture' },
  },
  ask: {
    label: 'What to ask your lighting supplier',
    items: [
      ['Constant voltage (CV) or constant current (CC)', 'CV strips take Lume CV Dim or CV RGB+. CC fixtures take Lume CC-CCT.'],
      ['12 V or 24 V', 'The power supply must match the strip.'],
      ['Dimmable driver, and which type', 'Phase-cut takes a Layer Dimmer. 0–10 V takes Layer Dimmer Analog.'],
    ],
  },
  dali: 'DALI lighting connects through Core DALI, a gateway in the electrical panel that talks to the DALI drivers.',
};

export const REACH = {
  label: 'Climate and TV',
  title: 'Reach',
  lede: 'Reach runs the AC and TV from the app, the way their remotes do.',
  reachLabel: 'Reach, by the TV or on the wall',
  reachNote: 'Reach sends infrared, so it needs a clear line to the AC or TV. It joins your Wi-Fi.',
  photo: 'reach-open',
  photoTag: 'Reach IR on the TV console, with the TV and the AC',
};

// Sensors: what each kind notices, and where each goes in a home.
export const AWARE = {
  photoTitle: 'Lights that notice you',
  photoBody: 'At night, a sensor turns on a low light as you walk down the hall, and turns it off once you have passed.',
  label: 'Aware',
  title: 'Sensors',
  lede: 'Each sensor notices something different: movement, people sitting still, a door opening or a knock.',
  hub: 'Sensors do not switch anything themselves. They tell the hub, and your scenes act on it.',
  types: [
    {
      id: 'motion', kind: 'Motion', how: 'PIR', products: ['Aware Motion'],
      body: 'Notices movement and measures the light level, so lights can come on only when it is dark.',
      power: 'Battery', where: 'Corridors, bathrooms and entrances',
      limit: 'It may not notice someone sitting still.',
    },
    {
      id: 'presence', kind: 'Presence', how: 'mmWave radar', products: ['Aware Wave', 'Aware Wave Pro'],
      body: 'Notices people even when they sit still, reading, working or watching TV, so the lights stay on.',
      variants: [['Aware Wave', 'USB powered, with flexible placement: a surface, a wall or the ceiling.'], ['Aware Wave Pro', 'Fixed to the ceiling, powered from the mains.']],
      where: 'Living rooms and studies',
    },
    {
      id: 'contact', kind: 'Door and window', how: 'Magnet and contact sensor', products: ['Aware Contact'],
      body: 'Knows when a door or window is open or closed.',
      uses: ['An alert when the main door opens at night.', 'The AC switches off when the balcony door opens.'],
      power: 'Battery', where: 'Main door, balcony and windows',
    },
    {
      id: 'vibration', kind: 'Vibration', how: 'Vibration sensor', products: ['Aware Vibration'],
      body: 'Sends an alert when a safe, a cabinet or a window is moved or knocked.',
      power: 'Battery', where: 'Safes, cabinets and windows',
    },
  ],
  plan: {
    label: 'Aware',
    title: 'Where each sensor goes',
    lede: 'An example apartment. We plan the positions with you, room by room.',
    rooms: { balcony: 'Balcony', living: 'Living', study: 'Study', corridor: 'Corridor', bedroom: 'Bedroom', foyer: 'Entrance', kitchen: 'Kitchen', bath: 'Bath' },
    spots: [
      ['corridor', 'motion', 'Corridor', 'Aware Motion', 'At night, a low light comes on as you walk through, and goes off after you pass.'],
      ['sofa', 'presence', 'Sofa', 'Aware Wave Pro', 'The lights stay on while you watch TV, even when you sit still.'],
      ['study', 'presence', 'Study', 'Aware Wave', 'The desk light stays on while you read or work.'],
      ['mainDoor', 'contact', 'Main door', 'Aware Contact', 'An alert on your phone if the main door opens at night.'],
      ['balcony', 'contact', 'Balcony door', 'Aware Contact', 'The AC switches off when the balcony door is left open.'],
      ['safe', 'vibration', 'Bedroom safe', 'Aware Vibration', 'An alert if the safe is moved.'],
    ],
  },
};

export const CORE = {
  photoTag: 'Core Matter next to the router',
  label: 'The hub and open standards',
  title: 'Core',
  lede: 'Core is the hub. Switches, panels and sensors connect to it over Zigbee, and it connects them to the app and your voice assistant.',
  cols: [
    'It sits on a shelf near your Wi-Fi router, wired in by a cable.',
    'For Apple Home, choose Core Matter. Your switches and devices stay the same.',
  ],
  gridLabel: 'Hubs and gateways',
};

export const BACK = {
  label: 'Smartify Home',
  title: 'Book a free consultation',
  lede: 'Message us on WhatsApp with your city, your home size and whether interiors have started. We plan the home with you and send an itemised quote.',
  button: 'Message us on WhatsApp',
  phone: '+91 79491 21212',
  note: 'Rooms in this catalogue are generated illustrations. The products in them are real product photos.',
};

// Privacy: a full-bleed photo with a card. Unconfirmed details go in one quiet line, never a table of "Confirming".
export const PRIVACY = {
  photo: 'bedroom-toq',
  label: 'Privacy',
  title: 'Your home\'s data can stay in your home',
  lede: 'Most Wi-Fi smart panels need the maker\'s cloud to work. A Smartify home doesn\'t have to.',
  body: 'Your switches, modules and sensors talk to the hub over Zigbee, inside your home.',
  // hub_offline and power_cut print here since the What if page was dropped: still pending, so they still hold a --final build.
  // A quiet block at the bottom of the card: self-hosting and your own apps, from the self_hosting and own_apps_ai facts
  // (FACT_WORDING). Claude and ChatGPT are cloud services: the apps run in the home and may connect to them.
  own: { label: 'Prefer to run it yourself?', facts: ['self_hosting', 'own_apps_ai'], logos: [['homeassistant', 'Home Assistant'], ['claude', 'Claude'], ['openai', 'ChatGPT']] },
  pending: { local_only_hubs: 'which hubs support local-only', offline: 'what works without the internet', local_only_remote: 'control from outside the home', hub_offline: 'what happens when the hub is down', power_cut: 'what happens in a power cut' },
};

// Warranty: the gold TAC on oak, full bleed, with the warranty said once.
export const WARRANTY = {
  photo: 'oak',
  label: 'Warranty',
  title: (years, rest) => `${years}-year warranty ${rest}`,
  who: 'Your quote, warranty and support stay with Smartify. A vetted local partner installs your system.',
};

export const BEING_CONFIRMED = 'Being confirmed';

// Confirmed facts reworded to the copy rule. Used only while the fact still reads exactly as below,
// so a changed fact prints as written rather than silently keeping old wording.
export const FACT_WORDING = {
  hub_coverage: ['One Core per 1,000 sq ft per floor', 'A Core for every 1,000 sq ft on each floor'],
  matter: ['Devices stay the same; Matter needs Core Matter', 'Devices stay the same. Apple Home and Matter need Core Matter.'],
  warranty_extendable: ['Extendable with an add-on', 'You can extend it with an add-on.'],
  local_only: ['A local-only setup is available: automations run on the hub in your home, with no cloud account', 'Available. Automations run on the hub in your home, with no cloud account.'],
  self_hosting: ['Self-hosting on Home Assistant is available, on your own hardware', 'Your home can also run on Home Assistant, on your own hardware.'],
  own_apps_ai: ['You can build your own apps that run in your home and connect them to Claude or ChatGPT', 'You can build your own apps that run in your home and, if you choose, connect them to Claude or ChatGPT.'],
};
