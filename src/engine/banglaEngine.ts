import type { Analysis, SceneBrief, ShotPlan } from '../../shared/types';

/**
 * DEMO MODE analyser for Bangla scripts. Keyword rules only, no AI model.
 * Film terms (sizes, angles, movement, lens) stay in English, as used on set.
 */
const nfc = (s: string) => s.normalize('NFC');
const re = (s: string) => new RegExp(nfc(s));

export const isBangla = (s: string) => /[\u0980-\u09FF]/.test(s);

type Beat = 'action' | 'perception' | 'turn' | 'dialogue' | 'movement' | 'emotion' | 'detail';
const RULES: [Beat, RegExp][] = [
  ['dialogue', re('["“”]|বলে|বলল|জিজ্ঞ|চিৎকার করে বল|ফিসফিস')],
  ['perception', re('শুন|শোন|দেখে|দেখতে|দেখল|তাকিয়ে দেখ|বুঝতে পার|টের পা|খুঁজে পা')],
  ['turn', re('ঘুরে|ফিরে তাকা|থেমে|থমকে|হাজির|বেরিয়ে আসে')],
  ['movement', re('হাঁট|হেঁটে|দৌড়|ছুট|ঢোকে|ঢুকে|চলে যা|এগিয়ে|নেমে|উঠে যা|পিছু')],
  ['emotion', re('কাঁদ|কান্না|হাসে|হাসি|কাঁপ|ভয়|রাগ|চোখে জল|দীর্ঘশ্বাস|চমকে')],
  ['detail', re('চিঠি|ফোন|চাবি|ছবিটা|দরজার হাতল|আংটি|বন্দুক|ছুরি|হাতে নেয়|তুলে নেয়')],
];

const PEOPLE = ['যুবক', 'যুবতী', 'তরুণী', 'তরুণ', 'ছেলে', 'মেয়ে', 'লোক', 'মহিলা', 'শিশু', 'বৃদ্ধা', 'বৃদ্ধ', 'মা', 'বাবা', 'ছাত্র', 'শিক্ষক'];
const PLACES = ['ছাদ', 'শোবার ঘর', 'রান্নাঘর', 'অফিস', 'রাস্তা', 'গলি', 'জঙ্গল', 'নদী', 'মাঠ', 'সেতু', 'গ্রাম', 'বাজার', 'ট্রেন', 'স্টেশন', 'হাসপাতাল', 'ক্লাসরুম', 'লাইব্রেরি', 'ক্যাফে', 'গাড়ি', 'বারান্দা', 'সিঁড়ি', 'ঘর', 'বাড়ি'];
const OUTSIDE = ['ছাদ', 'রাস্তা', 'গলি', 'জঙ্গল', 'নদী', 'মাঠ', 'সেতু', 'গ্রাম', 'বাজার'];

/** A whole word, optionally with a common Bangla suffix (টি, টা, ের, কে...). */
const hasWord = (text: string, w: string) =>
  re(`(^|[\\s,।!?"“”])${w}(টি|টা|টিকে|টাকে|টির|টার|কে|র|ের|ে|তে|য়)?(?=$|[\\s,।!?"“”])`).test(text);

export function splitBanglaBeats(text: string): string[] {
  return nfc(text)
    .split(/[।.!?;\n]+|\s+(?=(?:তারপর|হঠাৎ|এরপর)\s)/u)
    .flatMap((s) => s.split(re('\\s+(?:এবং|আর)\\s+')))
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
}

export function analyseBangla(brief: SceneBrief): Analysis {
  const text = nfc(brief.description.trim());
  const beats = splitBanglaBeats(text);
  const given = brief.characters.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  const found = PEOPLE.filter((p) => hasWord(text, nfc(p)));
  const characters = given.length ? given : found.length ? found : ['প্রধান চরিত্র'];
  const lead = characters[0];
  const night = re('রাত|চাঁদ|অন্ধকার').test(text);
  const dusk = re('সন্ধ্যা|বিকেল|ভোর|সূর্যাস্ত').test(text);
  const place = brief.location.trim() || PLACES.find((p) => hasWord(text, nfc(p))) || 'লোকেশন';
  const time = night ? 'রাত' : dusk ? 'গোধূলি' : 'দিন';
  const exterior = OUTSIDE.some((p) => nfc(place).includes(nfc(p)));
  const tense = /tense|thrill|horror|mystery|suspense/i.test(brief.mood);
  const key = night
    ? 'ঠান্ডা low-key চাঁদের আলো, সাথে একটি উষ্ণ practical light'
    : dusk ? 'নিচু উষ্ণ সূর্যের key light, লম্বা ছায়া' : exterior ? 'নরম দিনের আলো, ছায়ার দিকে negative fill' : 'জানালা থেকে আসা নরম key light';

  const shot = (p: Partial<ShotPlan> & Pick<ShotPlan, 'size' | 'description' | 'rationale'>): ShotPlan => ({
    angle: 'Eye level', movement: 'Static', lens: '35mm', composition: 'Rule of thirds, দৃষ্টির দিকে lead room',
    lighting: key, depthOfField: 'Medium', screenDirection: `${lead} ফ্রেমের ডান দিকে তাকিয়ে`, transition: 'Cut', duration: 4, ...p,
  });

  const shots: ShotPlan[] = [shot({
    size: exterior ? 'EWS' : 'WS', lens: '24mm', depthOfField: 'Deep', duration: 5,
    angle: re('একা|নিঃসঙ্গ').test(text) ? 'High angle' : 'Eye level',
    composition: 'চারপাশে খোলা জায়গা রেখে চরিত্রকে ছোট করে third line-এ রাখা',
    description: `${place} ও সময় (${time}) প্রতিষ্ঠা করা; ${lead} সেই পরিবেশের মধ্যে।`,
    rationale: 'Close shot-এর আগে দর্শকের জায়গা ও সময় বোঝা দরকার; চরিত্রের ছোট আকার আবেগের শুরুটা ঠিক করে দেয়।',
  })];

  beats.forEach((s, i) => {
    const beat = RULES.find(([, r]) => r.test(s))?.[0] ?? 'action';
    const late = i >= beats.length / 2;
    if (beat === 'perception') {
      shots.push(shot({ size: 'CU', lens: '85mm', depthOfField: 'Shallow', movement: 'Push in', duration: 3, description: `${s}। ${lead}-এর মুখে প্রতিক্রিয়া ধরে রাখা।`, rationale: 'লম্বা lens-এ ধীর push in কারণ দেখানোর আগে উপলব্ধির মুহূর্তটিকে আলাদা করে।' }));
      if (brief.complexity !== 'Simple')
        shots.push(shot({ size: 'POV', lens: '50mm', movement: 'Pan', duration: 3, transition: 'Eyeline match', description: `${lead}-এর দৃষ্টিকোণ থেকে উৎস খোঁজা।`, screenDirection: 'মাথা ঘোরানোর দিকেই pan', rationale: 'চরিত্র কী দেখছে তা দেখালে দর্শক তার সমান জানে।' }));
    } else if (beat === 'turn') {
      shots.push(shot({ size: 'MCU', lens: '50mm', depthOfField: 'Shallow', movement: tense ? 'Arc' : 'Static', angle: tense ? 'Low angle' : 'Eye level', transition: 'Match on action', duration: 5, description: `${s}। পুরো ভঙ্গিটা ফ্রেমে থাকবে।`, rationale: 'ঘুরে তাকানো একটি reveal; MCU-তে ভঙ্গি ও মুখের পরিবর্তন দুটোই পড়া যায়।' }));
    } else if (beat === 'dialogue') {
      const other = characters[1] ?? 'অন্যজন';
      shots.push(shot({ size: 'OTS', lens: '50mm', description: `${s}। ${other}-এর কাঁধের ওপর দিয়ে ${lead}।`, rationale: 'OTS দুজনের eyeline ও axis প্রতিষ্ঠা করে।' }));
      shots.push(shot({ size: 'OTS', lens: '50mm', description: `Reverse: ${lead}-এর কাঁধের ওপর দিয়ে ${other}।`, screenDirection: `${other} বাম দিকে তাকিয়ে (180° line-এর একই পাশে)`, rationale: 'মিলানো reverse shot screen direction ঠিক রাখে।' }));
    } else if (beat === 'movement') {
      shots.push(shot({ size: 'FS', lens: '32mm', movement: 'Tracking', duration: 5, description: `${s}।`, screenDirection: 'বাম থেকে ডানে গতি, পরের shot-এও একই', rationale: 'Full shot-এ শরীরের গতি বোঝা যায়; tracking গতির ধারাবাহিকতা রাখে।' }));
    } else if (beat === 'detail') {
      shots.push(shot({ size: 'INSERT', lens: '100mm macro', depthOfField: 'Very shallow', duration: 2, description: `${s}।`, rationale: 'গল্পের জরুরি বস্তুটি যেন দর্শকের চোখ এড়িয়ে না যায়।' }));
    } else if (beat === 'emotion') {
      shots.push(shot({ size: 'CU', lens: '85mm', depthOfField: 'Shallow', description: `${s}।`, rationale: 'অনুভূতিটা ভেতরের, তাই মুখই সেটা বহন করে।' }));
    } else {
      shots.push(shot({ size: late ? 'MCU' : 'MS', lens: late ? '50mm' : '35mm', description: `${s}।`, rationale: late ? 'দৃশ্য এগোনোর সাথে কাছের framing দর্শকের সম্পৃক্ততা বাড়ায়।' : 'Medium shot চরিত্রের আচরণকে পরিবেশের সাথে যুক্ত রাখে।' }));
    }
  });

  if (brief.complexity === 'Complex')
    shots.push(shot({ size: 'MS', lens: '28mm', movement: 'Handheld', description: `Safety angle: ${lead}-কে three-quarter position থেকে পুরো মুহূর্তটা cover করা।`, rationale: 'বাড়তি coverage edit-এ timing ঠিক করার সুযোগ দেয়।' }));
  shots.push(shot({ size: 'ECU', lens: '100mm', depthOfField: 'Very shallow', duration: 3, description: `${lead}-এর চোখের প্রতিক্রিয়া। কিছুক্ষণ ধরে রেখে শেষ।`, rationale: 'প্রতিক্রিয়ায় শেষ করলে প্রশ্নটা পরের দৃশ্যে চলে যায়।' }));

  const limit = brief.complexity === 'Simple' ? 5 : brief.complexity === 'Standard' ? 9 : 16;
  return {
    summary: beats.join('। ') + '।',
    characters,
    actions: beats,
    emotionalArc: tense ? 'স্থিরতা → সতর্কতা → অস্বস্তি' : 'শান্ত শুরু → পরিবর্তন → প্রতিক্রিয়া',
    environment: `${exterior ? 'EXT' : 'INT'}. ${place} — ${time}`,
    continuityNotes: [
      'প্রধান চরিত্রের eyeline ধরে 180° line ঠিক করুন, camera এক পাশেই রাখুন।',
      'ঘোরার সময় মাথা ও শরীরের অবস্থান মিলিয়ে নিন।',
      night ? 'সব setup-এ চাঁদের আলোর দিক একই রাখুন।' : 'সূর্যের কোণ খেয়াল রাখুন; wide shot আগে নিন।',
      ...(brief.instructions ? [`আপনার নির্দেশনা (demo mode-এ নিজে প্রয়োগ করুন): ${brief.instructions}`] : []),
    ],
    shots: shots.length > limit ? [...shots.slice(0, limit - 1), shots[shots.length - 1]] : shots,
  };
}
