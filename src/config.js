// Everything you are likely to tweak lives here.

export const GAME = {
  timeLimit: 95,        // seconds to reach Hinjewadi
  maxSpeed: 25,         // metres per second
  accel: 9,
  brake: 24,
  steer: 10.5,          // sideways metres per second
  chaiTime: 4,          // seconds gained per cutting chai
  baseFare: 140,
  kmhFactor: 2.3,       // what the speedometer shows
};

// The route. `end` is metres from the start. half = half the road width.
export const ZONES = [
  {
    id: 'swargate', name: 'Swargate', mr: 'स्वारगेट', end: 380, half: 7, lanes: [-5.1, -1.7, 1.7, 5.1],
    sky: ['#4aa8dc', '#ffe3b0'], sun: '#ffe2b0', sunI: 3.0, amb: 1.5, rain: 0,
    traffic: 10, mix: { car: 4, scooter: 4, rick: 3, bus: 2, truck: 1 }, potholes: 5, breakers: [],
  },
  {
    id: 'peth', name: 'Shaniwar Wada', mr: 'शनिवार वाडा', end: 760, half: 5.4, lanes: [-3.5, 0, 3.5],
    sky: ['#3f9fe0', '#ffd79a'], sun: '#ffd9a0', sunI: 3.1, amb: 1.45, rain: 0,
    traffic: 8, mix: { car: 2, scooter: 5, rick: 3, cart: 2, truck: 1 }, potholes: 5, breakers: [560],
  },
  {
    id: 'fc', name: 'FC Road', mr: 'एफ.सी. रोड', end: 1160, half: 7, lanes: [-5.1, -1.7, 1.7, 5.1],
    sky: ['#58b0dd', '#fff0c4'], sun: '#fff0cc', sunI: 2.8, amb: 1.6, rain: 0,
    traffic: 13, mix: { car: 3, scooter: 8, rick: 2, bus: 1 }, potholes: 5, breakers: [900],
  },
  {
    id: 'uni', name: 'University Chowk', mr: 'विद्यापीठ चौक', end: 1540, half: 7, lanes: [-5.1, -1.8, 1.8, 5.1],
    sky: ['#7d97b0', '#ffc489'], sun: '#ffbf85', sunI: 2.4, amb: 1.5, rain: 0,
    traffic: 12, mix: { car: 6, scooter: 4, rick: 2, bus: 2, tanker: 1 }, potholes: 5, breakers: [],
  },
  {
    id: 'hinjewadi', name: 'Hinjewadi', mr: 'हिंजवडी', end: 2000, half: 7, lanes: [-5.1, -1.7, 1.7, 5.1],
    sky: ['#4d6272', '#a9b9bd'], sun: '#d5e2e6', sunI: 1.4, amb: 1.75, rain: 1,
    traffic: 12, mix: { car: 7, scooter: 3, rick: 1, bus: 2, tanker: 2 }, potholes: 14, breakers: [1700],
  },
];

export const LENGTH = ZONES[ZONES.length - 1].end;
export const JAM_AT = 1330;     // the University Chowk signal
export const zoneAt = (s) => ZONES.find((z) => s < z.end) || ZONES[ZONES.length - 1];
export const halfAt = (s) => {   // road narrows and widens smoothly between zones
  for (let i = 0; i < ZONES.length - 1; i++) {
    const d = s - ZONES[i].end;
    if (Math.abs(d) < 10) {
      const t = (d + 10) / 20;
      return ZONES[i].half + (ZONES[i + 1].half - ZONES[i].half) * t * t * (3 - 2 * t);
    }
  }
  return zoneAt(s).half;
};

// Puneri patya. Marathi first, then what it means.
export const PATYA = [
  { s: 120, mr: ['हॉर्न वाजवल्याने', 'रस्ता रुंद होत नाही.'], en: 'Honking does not make the road wider.' },
  { s: 290, mr: ['घाई असेल तर', 'काल निघायचे होते.'], en: 'In a hurry? You should have left yesterday.' },
  { s: 470, mr: ['दुपारी १ ते ४ बंद.', 'आम्ही झोपलो आहोत.'], en: 'Closed 1 to 4. We are sleeping.' },
  { s: 690, mr: ['गाय रस्त्याची मालक आहे.', 'आपण पाहुणे आहात.'], en: 'The cow owns this road. You are a guest.' },
  { s: 850, mr: ['पत्ता विचारू नये.', 'आम्हालाही माहीत नाही.'], en: "Don't ask for directions. We don't know either." },
  { s: 1060, mr: ['चहा घ्या. मीटिंग', 'कुठे पळून जात नाही.'], en: 'Have some tea. The meeting is not running away.' },
  { s: 1255, mr: ['सिग्नल लाल आहे,', 'तुम्ही होऊ नका.'], en: "The signal is red. You don't have to be." },
  { s: 1590, mr: ['येथे खड्डे', 'मोफत मिळतात.'], en: 'Potholes available here, free of cost.' },
  { s: 1850, mr: ['आयटी पार्क जवळच आहे.', 'असे सगळेच म्हणतात.'], en: 'The IT park is very near. Everyone says so.' },
];

// What the passenger says.
export const LINES = {
  start: ['Bhau, Hinjewadi! Standup starts soon!', 'Kaka, lavkar! My manager is already typing...'],
  crash: ['Arre bhau! Haluuu!', 'My laptop! It has the only copy!', 'Aai ga! Are you driving or debugging?', 'I will walk. No, wait. Drive.'],
  pothole: ['Aai ga! My back!', 'Was that a pothole or a swimming pool?', 'My tiffin just did a backflip!'],
  breaker: ['Speed breaker, bhau! It has one job!', 'I left my stomach at that speed breaker.'],
  near: ['Ek number!', 'Kay cut marla, bhau!', 'Smooth! Five stars!', 'Do that again. Actually, don\'t.'],
  chai: ['Cutting chai! Now we are talking.', 'Chai first, standup later.'],
  honk: ['Bhau, my ears!', 'Honking will not fix my sprint.'],
  cow: ['Let her go first. She has right of way.', 'Even my manager moves faster than this cow.'],
  jam: ['University Chowk. My old enemy.'],
  low: ['One more bump and I am booking a cab!'],
  late: ['They have started screen sharing!', '"Can everyone see my screen?" Hurry!'],
  rain: ['Rain? Now? Of course.'],
};
