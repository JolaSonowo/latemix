/* Demo world for a fresh database. Every DJ, listener, mix, venue and comment here is fictional.
   Demo accounts can't be logged into with a password; the "Try the demo" buttons use them. */
import crypto from 'node:crypto';
import { GENRE_INDEX, CITY_INDEX, makeTracklist, venueCoords, rng, pick } from '../public/js/shared.js';

const DAY = 86400000;

// handle, name, city, genres, bookable, bio. All fictional: mostly US cities, plus a few abroad.
const DJS = [
  ['jake-maddox', 'Jake Maddox', 'miami', ['tech-house', 'house'], true, 'Miami pool-party regular. Big basslines, bigger drops, zero filler.'],
  ['kade-mercer', 'Kade Mercer', 'new-york', ['tech-house', 'ukg'], true, 'Groove-first tech house with a garage heart. Bushwick warehouse Saturdays, every week.'],
  ['jolene-rae', 'Jolene Rae', 'chicago', ['tech-house', 'house'], true, 'Chicago-raised, festival-tested. Jackin’ grooves and vocals you’ll be singing all week.'],
  ['cole-sterling', 'Cole Sterling', 'houston', ['tech-house', 'melodic-techno'], true, 'Rolling tech house with big-room builds. From Houston rooftops to desert festivals.'],
  ['north-horizon', 'North Horizon', 'san-francisco', ['melodic-techno'], true, 'Sunset-to-sunrise melodic journeys, from Bay Area warehouses to desert festivals.'],
  ['nora-vance', 'Nora Vance', 'berlin', ['melodic-techno', 'techno'], false, 'Emotional, driving and dark around the edges. Berlin by way of Oslo.'],
  ['sadie-rivers', 'Sadie Rivers', 'los-angeles', ['melodic-techno', 'house'], true, 'Rooftop sunsets over LA: soaring synths and slow-burning builds.'],
  ['brooke-calloway', 'Brooke Calloway', 'miami', ['house', 'afro-house'], true, 'South Beach resident. Warm, melodic and made for golden hour.'],
  ['holly-sundown', 'Holly Sundown', 'chicago', ['house'], false, 'Vocal house from Chicago. Every set builds to one big singalong.'],
  ['hudson-heat', 'Hudson Heat', 'new-york', ['house', 'hiphop'], true, 'Brooklyn loft parties, block-party rap and everything soulful.'],
  ['amber-lane', 'Amber Lane', 'detroit', ['house', 'techno'], true, 'Motor City soul meets machine funk: warm pads over steel drums.'],
  ['redline', 'Redline', 'london', ['techno'], false, 'Industrial textures, long blends and four-hour closing sets in East London warehouses.'],
  ['nova-noir', 'Nova Noir', 'paris', ['techno', 'melodic-techno'], true, 'Dark, elegant techno for after-hours in the 11th.'],
  ['eastside-acid', 'Eastside Acid', 'detroit', ['techno', 'tech-house'], true, 'Warehouse techno with an acid streak, straight from Detroit’s east side.'],
  ['evan-prescott', 'Evan Prescott', 'atlanta', ['afro-house', 'house'], true, 'Big percussion, bigger chords. Atlanta’s sunrise-set specialist.'],
  ['ben-fowler', 'Ben Fowler', 'amsterdam', ['afro-house', 'house'], true, 'Big drums and warm chords on Amsterdam canal boats. Sunday sessions, every week.'],
  ['emma-hale', 'Emma Hale', 'lisbon', ['deep-house', 'afro-house'], true, 'Lisbon rooftop resident with a record bag full of deep, percussive grooves.'],
  ['desert-bloom', 'Desert Bloom', 'las-vegas', ['melodic-techno', 'afro-house'], true, 'Vegas pool decks and desert parties: ethereal vocals, rolling drums, big skies.'],
  ['oliver-keys', 'Oliver Keys', 'london', ['amapiano', 'afro-house'], true, 'Marathon Sunday sets that drift from soulful piano into deep log-drum territory.'],
  ['max-rook', 'Max Rook', 'new-york', ['drill', 'hiphop'], true, 'Brooklyn drill, mixed hard and fast. Sliding 808s all night.'],
  ['kayla-cuts', 'Kayla Cuts', 'new-york', ['tech-house', 'house'], true, 'New York’s go-to for tech house. Big hooks, rolling basslines, crowd in the palm of her hand.'],
  ['tanner-briggs', 'Tanner Briggs', 'houston', ['hiphop', 'drill'], true, 'Houston club rap and drill, chopped, screwed and turned all the way up.'],
  ['luke-ashford', 'Luke Ashford', 'san-francisco', ['deep-house', 'disco'], true, 'Sunset deep house on Bay Area rooftops. Warm keys, cold drinks.'],
  ['velvet-static', 'Velvet Static', 'toronto', ['deep-house', 'disco'], false, 'Late-night deep cuts and disco edits, blended slow and smooth.'],
  ['sandbar-sun', 'Sandbar Sun', 'ibiza', ['disco', 'house'], true, 'Ibiza beach-bar favorite. Nu-disco, Balearic grooves and sunsets.'],
  ['drew-whitaker', 'Drew Whitaker', 'los-angeles', ['disco', 'house'], true, 'Boogie, disco edits and mirrorball house, played loud in LA.'],
  ['night-owl', 'Night Owl', 'london', ['dnb'], true, 'Late-night rollers and liquid gems, mixed fast and tight on three decks.'],
  ['chloe-sutton', 'Chloe Sutton', 'sydney', ['dnb', 'ukg'], true, 'Sydney’s bass ambassador: liquid, jungle and a little garage.'],
  ['ryan-cross', 'Ryan Cross', 'new-york', ['drill', 'hiphop'], true, 'New York drill and Jersey club, with scratch routines in between.'],
  ['two-step-tess', 'Two Step Tess', 'manchester', ['ukg'], true, 'Speed garage, two-step and bassline. Manchester’s finest shuffle.'],
  ['connor-blake', 'Connor Blake', 'washington-dc', ['hiphop', 'afrobeats'], true, 'D.C. party DJ: rap, pop edits and the hits everyone knows.'],
  ['westside-wren', 'Westside Wren', 'los-angeles', ['hiphop'], true, 'LA club rap and R&B blends, from Crenshaw to the Hollywood Hills.'],
  ['jack-colter', 'Jack Colter', 'chicago', ['drill', 'hiphop'], true, 'Chicago drill, blended with club rap and throwbacks.'],
];

// handle, title, dj, genre, minutes, days since release, plays
const MIXES = [
  ['pool-party-heat', 'Pool Party Heat', 'jake-maddox', 'tech-house', 62, 2, 412000],
  ['miami-after-dark', 'Miami After Dark', 'jake-maddox', 'tech-house', 70, 19, 268000],
  ['warehouse-saturdays', 'Warehouse Saturdays Vol. 3', 'kade-mercer', 'tech-house', 64, 5, 233000],
  ['tech-house-heaters', 'Tech House Heaters', 'jolene-rae', 'tech-house', 58, 9, 301000],
  ['festival-main-stage', 'Festival Main Stage Set', 'jolene-rae', 'tech-house', 75, 31, 377000],
  ['h-town-rooftop', 'H-Town Rooftop Session', 'cole-sterling', 'tech-house', 66, 12, 158000],
  ['jungle-sunrise', 'Jungle Sunrise', 'north-horizon', 'melodic-techno', 90, 3, 356000],
  ['fog-city-ceremony', 'Fog City Ceremony', 'north-horizon', 'melodic-techno', 82, 27, 289000],
  ['northern-lights', 'Northern Lights', 'nora-vance', 'melodic-techno', 72, 8, 197000],
  ['pacific-sunset', 'Pacific Sunset', 'sadie-rivers', 'melodic-techno', 88, 4, 318000],
  ['desert-full-moon', 'Desert Full Moon', 'cole-sterling', 'melodic-techno', 76, 22, 176000],
  ['desert-stars', 'Desert Stars', 'desert-bloom', 'melodic-techno', 80, 15, 141000],
  ['golden-hour-terrace', 'Golden Hour Terrace', 'brooke-calloway', 'house', 80, 6, 264000],
  ['warehouse-sermon', 'Warehouse Sermon', 'holly-sundown', 'house', 66, 11, 203000],
  ['brooklyn-loft-party', 'Brooklyn Loft Party', 'hudson-heat', 'house', 70, 7, 171000],
  ['motor-city-soul', 'Motor City Soul', 'amber-lane', 'house', 63, 25, 110000],
  ['labor-day-closing', 'Labor Day Closing Party', 'sadie-rivers', 'house', 95, 36, 402000],
  ['concrete-hymns', 'Concrete Hymns', 'redline', 'techno', 75, 4, 167000],
  ['4am-hackney', '4AM Hackney', 'redline', 'techno', 68, 19, 92000],
  ['rive-gauche-after-hours', 'Rive Gauche After Hours', 'nova-noir', 'techno', 77, 9, 126000],
  ['eastern-market-acid', 'Eastern Market Acid', 'eastside-acid', 'techno', 66, 14, 84000],
  ['assembly-line', 'Assembly Line', 'amber-lane', 'techno', 60, 41, 71000],
  ['peachtree-sunrise', 'Peachtree Sunrise', 'evan-prescott', 'afro-house', 74, 2, 242000],
  ['canal-sundays', 'Canal Sundays', 'ben-fowler', 'afro-house', 72, 4, 197000],
  ['drums-of-the-coast', 'Drums of the Coast', 'emma-hale', 'afro-house', 68, 12, 138000],
  ['desert-rituals', 'Desert Rituals', 'desert-bloom', 'afro-house', 78, 8, 221000],
  ['south-beach-afro', 'South Beach Afro', 'brooke-calloway', 'afro-house', 66, 22, 184000],
  ['rooftop-reset', 'Rooftop Reset', 'kayla-cuts', 'house', 64, 11, 203000],
  ['h-town-after-hours', 'H-Town After Hours', 'tanner-briggs', 'drill', 47, 9, 121000],
  ['sunday-service-4', 'Sunday Service Vol. 4', 'oliver-keys', 'amapiano', 62, 3, 284000],
  ['log-drum-theory', 'Log Drum Theory', 'oliver-keys', 'amapiano', 58, 21, 197000],
  ['back-outside', 'Back Outside', 'max-rook', 'drill', 55, 1, 231000],
  ['no-hooks', 'No Hooks, Just Drill', 'max-rook', 'drill', 52, 15, 118000],
  ['five-borough-pressure', 'Five Borough Pressure', 'ryan-cross', 'drill', 50, 6, 164000],
  ['south-side-slides', 'South Side Slides', 'jack-colter', 'drill', 48, 4, 142000],
  ['chi-town-throwbacks', 'Chi-Town Throwbacks', 'jack-colter', 'hiphop', 56, 20, 97000],
  ['piano-in-the-park', 'Piano in the Park', 'oliver-keys', 'amapiano', 64, 16, 171000],
  ['private-piano-hour', 'Private Piano Hour', 'oliver-keys', 'amapiano', 60, 9, 121000],
  ['mission-rooftop-deep', 'Mission Rooftop Deep', 'luke-ashford', 'deep-house', 70, 5, 132000],
  ['alfama-deep', 'Alfama Deep', 'emma-hale', 'deep-house', 70, 28, 97000],
  ['after-midnight-deep', 'After Midnight Deep', 'velvet-static', 'deep-house', 65, 13, 88000],
  ['last-train-rollers', 'Last Train Rollers', 'night-owl', 'dnb', 58, 1, 145000],
  ['liquid-lanterns', 'Liquid Lanterns', 'night-owl', 'dnb', 64, 23, 121000],
  ['bondi-bass', 'Bondi Bass', 'chloe-sutton', 'dnb', 60, 10, 98000],
  ['garage-classics-live', 'Garage Classics Live', 'two-step-tess', 'ukg', 55, 6, 176000],
  ['two-step-tuesday', 'Two Step Tuesday', 'two-step-tess', 'ukg', 52, 3, 134000],
  ['speed-garage-special', 'Speed Garage Special', 'kade-mercer', 'ukg', 50, 26, 89000],
  ['mirrorball-ibiza', 'Mirrorball Ibiza', 'sandbar-sun', 'disco', 72, 4, 187000],
  ['sunset-boogie', 'Sunset Boogie', 'drew-whitaker', 'disco', 66, 8, 142000],
  ['disco-lemonade', 'Disco Lemonade', 'velvet-static', 'disco', 48, 18, 78000],
  ['sunset-strings', 'Sunset Strings', 'luke-ashford', 'disco', 60, 33, 64000],
  ['third-ward-turn-up', 'Third Ward Turn-Up', 'tanner-briggs', 'hiphop', 55, 7, 276000],
  ['december-warm-up', 'December Warm-Up', 'ben-fowler', 'house', 61, 35, 233000],
  ['brooklyn-after-dark', 'Brooklyn After Dark', 'kayla-cuts', 'tech-house', 58, 2, 188000],
  ['capital-turn-up', 'Capital Turn-Up', 'connor-blake', 'afrobeats', 50, 8, 92000],
  ['sunset-blvd-blends', 'Sunset Blvd Blends', 'westside-wren', 'hiphop', 52, 5, 158000],
  ['rnb-after-hours', 'R&B After Hours', 'westside-wren', 'hiphop', 60, 17, 139000],
  ['block-party-breaks', 'Block Party Breaks', 'hudson-heat', 'hiphop', 48, 30, 88000],
];

const MOODS = {
  'tech-house': 'Rolling basslines, vocal hooks and a groove built for the main stage.',
  house: 'Warm basslines, soulful stabs and a groove that never lets go.',
  'melodic-techno': 'Soaring synths and hypnotic builds, from the first note to the sunrise.',
  'afro-house': 'Rolling percussion, deep chords and a sunrise-ready arc from start to finish.',
  amapiano: 'Log drums, lazy piano chords and a slow-burning build, made for the cookout that turns into an all-nighter.',
  techno: 'Driving kicks, hypnotic loops and pressure that builds to the very last track.',
  'deep-house': 'Warm keys, deep subs and golden-hour energy.',
  dnb: 'Fast breaks, heavy subs and rollers that keep the room moving.',
  ukg: 'Two-step swing, bumping subs and silky vocals.',
  disco: 'Funky basslines, sweeping strings and pure mirrorball joy.',
  afrobeats: 'Bouncy drums, sweet guitars and back-to-back party energy.',
  hiphop: 'Club rap, R&B blends and throwbacks, mixed live.',
  drill: 'Sliding 808s, skittering hats and dark piano, mixed hard and fast.',
};

// handle, name, city, favorite genres
const LISTENERS = [
  ['jordan', 'Jordan', 'new-york', ['tech-house', 'house', 'techno', 'drill']],
  ['maya', 'Maya', 'new-york', ['amapiano', 'afrobeats']],
  ['tyler', 'Tyler', 'new-york', ['tech-house', 'drill', 'dnb']],
  ['claire', 'Claire', 'new-york', ['afro-house', 'house']],
  ['ethan', 'Ethan', 'new-york', ['house', 'hiphop', 'drill']],
  ['chris', 'Chris', 'chicago', ['techno', 'tech-house', 'drill']],
  ['madison', 'Madison', 'atlanta', ['amapiano', 'afrobeats']],
  ['hannah', 'Hannah', 'berlin', ['techno', 'melodic-techno']],
  ['emily', 'Emily', 'los-angeles', ['melodic-techno', 'house', 'afro-house']],
  ['logan', 'Logan', 'miami', ['tech-house', 'house']],
  ['megan', 'Megan', 'houston', ['melodic-techno', 'tech-house']],
  ['nathan', 'Nathan', 'san-francisco', ['disco', 'house']],
  ['brandon', 'Brandon', 'austin', ['dnb', 'tech-house']],
  ['lauren', 'Lauren', 'washington-dc', ['afrobeats', 'amapiano']],
  ['ryan', 'Ryan', 'denver', ['dnb', 'techno']],
  ['olivia', 'Olivia', 'london', ['techno', 'house']],
];

const COMMENTS = [
  'This transition is unreal 🔥', 'Played this at my birthday and everyone lost it', 'Track ID on this one please?',
  'Sunday mood: handled', 'Need this on repeat all week', 'The build into the drop 😮‍💨', 'Insane selection from start to finish',
  'Came for one track, stayed for the whole mix', 'The blend here is so clean', 'Commute soundtrack for the week ✅',
  'Can you drop the tracklist for this bit?', 'Rewound this three times', 'Chef’s kiss on this section',
  'Who else is here after the party?', 'This bassline 🙌', 'Such a vibe', 'Perfect for the gym', 'The crowd went crazy when this dropped live',
];
const GENRE_COMMENTS = {
  'tech-house': ['That bassline is filthy 🔊', 'Pool party approved'],
  house: ['Pure house music all night long', 'That vocal!'],
  'melodic-techno': ['Goosebumps at the breakdown', 'Sunrise in audio form ☀️'],
  'afro-house': ['Sunrise energy ☀️', 'Those percussions are spiritual'],
  amapiano: ['Log drum heaven 🥁', 'Piano to the world 🎹'],
  techno: ['Relentless. Love it', '4am in a warehouse, perfect'],
  'deep-house': ['Rooftop vibes all day', 'So smooth'],
  dnb: ['Rollers all day', 'That reese bass 🤯'],
  ukg: ['Garage never dies', 'That shuffle 🕺'],
  disco: ['Mirrorball moment ✨', 'Can’t stop dancing'],
  afrobeats: ['Instant party starter', 'Cookout approved'],
  hiphop: ['Those blends though', 'Throwback heaven'],
  drill: ['That 808 slide 😤', 'Certified drill mix'],
};

const VENUES = ['The Basement', 'Warehouse 9', 'Rooftop 21', 'Unit 4', 'The Yard', 'Lot 22', 'Sunset Deck', 'Pier Sixteen', 'The Engine Room', 'Studio Bar', 'Garden Club', 'Loft 7', 'The Greenhouse', 'Dockside', 'Hall 3', 'Courtyard Social', 'Canal Terrace', 'Beach Club Sol', 'The Lot', 'Poolside'];

const EVENT_NAMES = {
  'tech-house': ['Pool Party', 'Tech House Takeover', 'Groove Therapy', 'Basement Heat'],
  house: ['Rooftop House Party', 'Jack Your Body', 'House Sessions', 'Terrace Sundays'],
  'melodic-techno': ['Sunset Ceremony', 'Moonrise Sessions', 'Open Air Ritual', 'Stargazer'],
  'afro-house': ['Afro House Sunset', 'Spirit Sessions', 'Sunrise Ritual', 'Drum Circle Day Party'],
  amapiano: ['Amapiano Sundays', 'Log Drum Social', 'Piano Picnic', 'Piano Nights'],
  techno: ['Warehouse Rave', 'Basement 4AM', 'Concrete Club Night', 'Industrial Night'],
  'deep-house': ['Deep Sundays', 'Rooftop Deep', 'Lazy Sunday Social', 'Sunset Deep'],
  dnb: ['Jungle Night', 'Rollers Only', 'Bass Pressure', 'Liquid Social'],
  ukg: ['Two Step Tuesday', 'Garage Classics Night', 'Sub Bass Social', 'Shuffle Club'],
  disco: ['Disco Brunch', 'Mirrorball', 'Boogie Nights', 'Roller Disco Social'],
  afrobeats: ['Afrobeats Night', 'Afrobeats Brunch', 'Friday Night Fever', 'Afrobeats After Dark'],
  hiphop: ['Block Party', 'Throwback Thursday', 'R&B Brunch', 'Hip-Hop Karaoke'],
  drill: ['Drill Night', 'Back Outside', 'No Hooks', 'Slide Thru'],
};
const EVENT_BLURBS = [
  'Doors open early, dancing until close. Come early for the warm-up.',
  'A proper night out with a sound system to match. Bring your friends.',
  'Good music, good people, no dress code. Just come ready to move.',
  'Our monthly favorite is back. Last one sold out, so don’t sleep on it.',
];
const PRICES = { UK: ['£', 5, 25], Nigeria: ['₦', 5000, 20000], Ghana: ['GH₵', 50, 200], 'South Africa': ['R', 100, 300], Kenya: ['KSh ', 1000, 3000], Germany: ['€', 10, 25], Netherlands: ['€', 10, 25], France: ['€', 10, 25], Spain: ['€', 20, 60], Portugal: ['€', 10, 30], Greece: ['€', 25, 70], Mexico: ['MX$', 300, 1200], Brazil: ['R$', 60, 250], Australia: ['A$', 20, 60], UAE: ['AED ', 50, 150], USA: ['$', 15, 40], Canada: ['CA$', 15, 40], Japan: ['¥', 2000, 4000] };
function priceFor(cityId, r) {
  if (r() < 0.25) return 'Free';
  const [cur, lo, hi] = PRICES[CITY_INDEX[cityId].country] || ['$', 10, 30];
  const step = hi >= 1000 ? 500 : 5;
  return cur + (Math.round((lo + r() * (hi - lo)) / step) * step).toLocaleString('en');
}

const newId = () => crypto.randomBytes(8).toString('base64url');

export function seed() {
  const now = Date.now();
  const r = rng('cueup-seed');
  const users = [], mixes = [], likes = [], follows = [], comments = [], plays = [], events = [], rsvps = [];
  const byHandle = {};
  const lockedPassword = () => ({ salt: crypto.randomBytes(16).toString('hex'), hash: crypto.randomBytes(64).toString('hex') });

  for (const [handle, name, city, genres, bookable, bio] of DJS) {
    const u = {
      id: newId(), handle, name, email: `${handle}@demo.latemix.invalid`, ...lockedPassword(), city, genres, demo: true,
      onboarded: true, createdAt: now - 400 * DAY,
      dj: {
        bio, genres, bookable, baseFollowers: Math.floor(3000 + r() * 40000),
        links: { booking: `bookings+${handle}@example.com`, instagram: '', soundcloud: '', website: '' },
      },
    };
    users.push(u); byHandle[handle] = u;
  }
  byHandle['kayla-cuts'].demoLogin = 'dj';

  for (const [id, title, dj, genre, minutes, daysAgo, playCount] of MIXES) {
    const g = GENRE_INDEX[genre];
    const bpm = g.bpm + Math.round((rng(id)() - 0.5) * 4);
    const { tracks, duration } = makeTracklist(id, bpm, minutes, genre);
    const owner = byHandle[dj];
    mixes.push({
      id, title, genre, bpm, duration, tracks, djId: owner.id, status: 'live', audio: null, cover: null,
      description: `${minutes} minutes of ${g.name.toLowerCase()} from ${owner.name}. ${MOODS[genre]}`,
      createdAt: now - daysAgo * DAY - Math.floor(r() * DAY), plays: playCount, baseLikes: Math.floor(playCount * (0.03 + r() * 0.03)),
    });
  }

  for (const [handle, name, city, genres] of LISTENERS) {
    const u = { id: newId(), handle, name, email: `${handle}@demo.latemix.invalid`, ...lockedPassword(), city, genres, demo: true, onboarded: true, createdAt: now - 200 * DAY, dj: null };
    users.push(u); byHandle[handle] = u;
  }
  byHandle.jordan.demoLogin = 'listener';

  const listeners = users.filter(u => !u.dj);
  const djs = users.filter(u => u.dj);
  for (const u of listeners) {
    // Follow DJs in their genres or city.
    for (const d of djs) if ((d.dj.genres.some(g => u.genres.includes(g)) && r() < 0.45) || d.city === u.city) follows.push({ from: u.id, to: d.id, at: now - Math.floor(r() * 90) * DAY });
    // Friends: people in the same city, plus a few others.
    for (const o of listeners) if (o !== u && (o.city === u.city || r() < 0.2)) follows.push({ from: u.id, to: o.id, at: now - Math.floor(r() * 90) * DAY });
    const fav = mixes.filter(m => u.genres.includes(m.genre));
    for (const m of fav) if (r() < 0.4) likes.push({ userId: u.id, mixId: m.id, at: now - Math.floor(r() * 20 * DAY) });
    for (let i = 0; i < 6; i++) plays.push({ userId: u.id, mixId: pick(r, fav).id, at: now - Math.floor(r() * 3 * DAY) });
  }
  // Jordan (the demo listener) follows all New York friends and a spread of DJs so the demo feed has plenty going on.
  const jordan = byHandle.jordan;
  for (const h of ['maya', 'tyler', 'claire', 'ethan', 'chris', 'madison', 'emily', 'kayla-cuts', 'tanner-briggs', 'max-rook', 'ryan-cross', 'jack-colter', 'night-owl', 'kade-mercer', 'north-horizon', 'brooke-calloway', 'jake-maddox', 'hudson-heat', 'eastside-acid', 'jolene-rae']) {
    if (!follows.some(f => f.from === jordan.id && f.to === byHandle[h].id)) follows.push({ from: jordan.id, to: byHandle[h].id, at: now - 10 * DAY });
  }
  plays.sort((a, b) => a.at - b.at);

  for (const m of mixes) {
    const n = Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const u = pick(r, listeners);
      const text = r() < 0.3 ? pick(r, GENRE_COMMENTS[m.genre]) : pick(r, COMMENTS);
      const at = Math.max(m.createdAt + 3600e3, now - Math.floor(r() * 10 * DAY));
      comments.push({ id: newId(), mixId: m.id, userId: u.id, text, t: r() < 0.7 ? Math.floor(r() * (m.duration - 60)) : null, at: Math.min(at, now) });
    }
  }
  comments.sort((a, b) => a.at - b.at);

  // Events: 1-3 per DJ, mostly in their home city, over the next six weeks. Lineups add a DJ who shares a genre.
  for (const d of djs) {
    const n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const city = r() < 0.85 ? d.city : pick(r, djs).city;
      const genre = pick(r, d.dj.genres);
      const guest = pick(r, djs.filter(o => o !== d && o.dj.genres.includes(genre)).concat([d]));
      const id = newId();
      events.push({
        id, title: pick(r, EVENT_NAMES[genre]), hostId: d.id, lineup: [...new Set([d.id, guest.id])], genre,
        date: new Date(now + Math.floor(1 + r() * 42) * DAY).toISOString().slice(0, 10), time: pick(r, ['14:00', '18:00', '20:00', '21:00', '22:00', '23:00']),
        venue: pick(r, VENUES), city, ...venueCoords(city, id), price: priceFor(city, r), link: '', description: pick(r, EVENT_BLURBS),
        baseGoing: Math.floor(15 + r() * 380), demo: true, createdAt: now - Math.floor(r() * 10) * DAY,
      });
    }
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  for (const u of listeners) {
    for (const e of events) if (e.city === u.city && r() < 0.45) rsvps.push({ userId: u.id, eventId: e.id, at: now - Math.floor(r() * 5) * DAY });
  }

  const db = { version: 6, createdAt: now, users, mixes, likes, follows, comments, plays, events, rsvps, eventSaves: [], presence: {}, sessions: {} };
  addPastNights(db, now);
  addPromoters(db, now);
  addV6(db, now);
  return db;
}

// Past New York nights the demo listener went to, each with an official recording posted by its host.
// host, guest, genre, days ago, minutes, plays
const PAST_NIGHTS = [
  ['kayla-cuts', 'jake-maddox', 'tech-house', 9, 74, 38400],
  ['night-owl', 'night-owl', 'dnb', 16, 62, 21900],
  ['kade-mercer', 'kade-mercer', 'tech-house', 23, 88, 27100],
];

export function addPastNights(db, now) {
  const r = rng('cueup-past-nights');
  const byHandle = Object.fromEntries(db.users.map(u => [u.handle, u]));
  const newYorkers = db.users.filter(u => !u.dj && u.city === 'new-york');
  for (const [host, guest, genre, daysAgo, minutes, playCount] of PAST_NIGHTS) {
    const h = byHandle[host];
    if (!h) continue;
    const id = newId();
    const title = pick(r, EVENT_NAMES[genre]);
    const venue = pick(r, VENUES);
    db.events.push({
      id, title, hostId: h.id, lineup: [...new Set([h.id, (byHandle[guest] || h).id])], genre,
      date: new Date(now - daysAgo * DAY).toISOString().slice(0, 10), time: '22:00', venue, city: 'new-york', ...venueCoords('new-york', id),
      price: '', link: '', description: pick(r, EVENT_BLURBS), baseGoing: Math.floor(120 + r() * 400), demo: true, past: true, createdAt: now - (daysAgo + 20) * DAY,
    });
    for (const u of newYorkers) {
      if ((u.demoLogin === 'listener' || r() < 0.5) && !db.rsvps.some(x => x.userId === u.id && x.eventId === id)) db.rsvps.push({ userId: u.id, eventId: id, at: now - (daysAgo + 5) * DAY });
    }
    const g = GENRE_INDEX[genre];
    const mixId = `live-${id}`;
    const bpm = g.bpm + Math.round((rng(mixId)() - 0.5) * 4);
    const { tracks, duration } = makeTracklist(mixId, bpm, minutes, genre);
    db.mixes.push({
      id: mixId, title: `Live at ${title}`, genre, bpm, duration, tracks, djId: h.id, status: 'live', audio: null, cover: null, eventId: id,
      description: `The official recording from ${title} at ${venue}, New York. ${MOODS[genre]}`,
      createdAt: now - (daysAgo - 2) * DAY, plays: playCount, baseLikes: Math.floor(playCount * 0.05),
    });
  }
}

// Promoters who run nights and book Latemix DJs. handle, name, city, genres, bio
const PROMOTERS = [
  ['lowlight', 'Lowlight', 'new-york', ['tech-house', 'house', 'amapiano'], 'Small rooms, big systems. Monthly parties across Brooklyn and Queens since 2019.'],
  ['night-shift-chi', 'Night Shift Chicago', 'chicago', ['techno', 'house', 'deep-house'], 'Warehouse parties on the West Side. No phones on the dance floor.'],
  ['after-dark-miami', 'After Dark Miami', 'miami', ['afrobeats', 'amapiano', 'afro-house'], 'Miami rooftops and beach sessions, every Friday and Sunday.'],
  ['sunset-social-la', 'Sunset Social', 'los-angeles', ['melodic-techno', 'afro-house', 'disco'], 'Day parties and sunset sessions around Los Angeles.'],
];

// v5: promoter accounts with their own events, saved events, and a few months of history so the admin analytics have something to show.
export function addPromoters(db, now) {
  const r = rng('cueup-promoters');
  db.eventSaves ||= [];
  const djs = db.users.filter(u => u.dj);
  const listeners = db.users.filter(u => !u.dj && !u.promoter);
  for (const [handle, name, city, genres, bio] of PROMOTERS) {
    if (db.users.some(u => u.handle === handle)) continue;
    const p = {
      id: newId(), handle, name, email: `${handle}@demo.latemix.invalid`, salt: crypto.randomBytes(16).toString('hex'), hash: crypto.randomBytes(64).toString('hex'),
      city, genres, demo: true, onboarded: true, emailVerified: true, createdAt: now - Math.floor(60 + r() * 200) * DAY, dj: null,
      promoter: { bio, links: { instagram: '', website: '' }, baseFollowers: Math.floor(800 + r() * 9000) },
    };
    if (handle === 'lowlight') p.demoLogin = 'promoter';
    db.users.push(p);
    for (let i = 0; i < 4; i++) {
      const genre = genres[i % genres.length];
      const pool = djs.filter(d => d.dj.genres.includes(genre));
      const near = pool.filter(d => d.city === city);
      const lineup = [...new Set([pick(r, near.length ? near : pool.length ? pool : djs), pick(r, pool.length ? pool : djs), pick(r, djs)])].slice(0, 2 + Math.floor(r() * 2)).map(d => d.id);
      const id = newId();
      const e = {
        id, title: pick(r, EVENT_NAMES[genre]), hostId: p.id, lineup, genre,
        date: new Date(now + Math.floor(3 + i * 9 + r() * 6) * DAY).toISOString().slice(0, 10), time: pick(r, ['21:00', '22:00', '23:00', '15:00']),
        venue: pick(r, VENUES), city, ...venueCoords(city, id), price: priceFor(city, r), link: 'https://tickets.example.com/' + id, description: pick(r, EVENT_BLURBS),
        baseGoing: Math.floor(60 + r() * 500), views: Math.floor(400 + r() * 4000), demo: true, createdAt: now - Math.floor(2 + r() * 20) * DAY,
      };
      db.events.push(e);
      for (const u of listeners) {
        if (u.city === city && r() < 0.5) db.rsvps.push({ userId: u.id, eventId: id, at: now - Math.floor(r() * 14 * DAY) });
        else if (r() < 0.08) db.eventSaves.push({ userId: u.id, eventId: id, at: now - Math.floor(r() * 14 * DAY) });
      }
    }
  }
  // The staff account used by the "Demo admin" button.
  if (!db.users.some(u => u.demoLogin === 'admin')) {
    db.users.push({ id: newId(), handle: 'latemix-team', name: 'Latemix Team', email: 'team@demo.latemix.invalid', salt: crypto.randomBytes(16).toString('hex'), hash: crypto.randomBytes(64).toString('hex'), city: 'new-york', genres: [], demo: true, onboarded: true, emailVerified: true, createdAt: now - 160 * DAY, dj: null, demoLogin: 'admin', staff: true });
  }
  // Spread sign-up dates over the last five months, growing towards today.
  for (const u of db.users) if (u.demo && !u.demoHistory) { u.createdAt = now - Math.floor(Math.pow(r(), 1.7) * 150) * DAY - Math.floor(r() * DAY); u.demoHistory = true; }
  // Daily listening for the last 60 days, ramping up.
  const live = db.mixes.filter(m => m.status === 'live');
  if (!db.plays.some(x => x.demoHistory)) {
    for (let d = 60; d >= 1; d--) {
      const n = Math.floor((40 + (60 - d) * 3.2) * (0.8 + r() * 0.4) * ([0, 6].includes(new Date(now - d * DAY).getDay()) ? 1.35 : 1));
      for (let i = 0; i < n; i++) db.plays.push({ userId: pick(r, listeners).id, mixId: pick(r, live).id, at: now - d * DAY + Math.floor(r() * DAY), demoHistory: true });
    }
    db.plays.sort((a, b) => a.at - b.at);
  }
}

// v6: set diaries, check-ins, group plans, alerts, ticket taps and tracking links, so the demo shows them.
const DIARY_NOTES = [
  'That closing track still lives in my head.', 'Perfect for the subway ride home.', 'The first hour is unreal.', 'Sound system was shaking the walls.',
  'Played this twice in a row.', 'Crowd went off at the drop.', 'Smooth all the way through.', 'Brought the whole group, worth it.',
  'A bit slow to warm up, then magic.', 'Best set I’ve seen this year.', '', '', '',
];
// Sets people logged that aren't on Latemix (all fictional).
const ELSEWHERE = [
  ['Nadia Voss', 'Sunrise set, Pier 9 Open Air'], ['Teo Marlow', 'Basement session, The Vault'], ['Dani Brooks', 'Rooftop day party'],
  ['Casey Lind', 'Radio show, hour two'], ['Dana Reese', 'Warehouse all-nighter'], ['Mike Carter', 'Festival tent, Saturday'],
];

export function addV6(db, now) {
  const r = rng('latemix-v6');
  Object.assign(db, { diary: db.diary || [], notifications: db.notifications || [], groupPlans: db.groupPlans || [], taps: db.taps || [], activeDays: db.activeDays || {} });
  db.settings ||= { embeds: { soundcloud: true, youtube: true, mixcloud: true } };
  const day = t => new Date(t).toISOString().slice(0, 10);
  const byHandle = Object.fromEntries(db.users.map(u => [u.handle, u]));
  const listeners = db.users.filter(u => u.demo && !u.dj && !u.promoter && !u.staff);
  const live = db.mixes.filter(m => m.status === 'live');
  const djs = db.users.filter(u => u.dj);
  const today = day(now);
  const addEntry = (u, e) => db.diary.push({ id: newId(), userId: u.id, mixId: null, eventId: null, djId: null, djName: '', title: '', rating: 0, note: '', checkin: false, ...e });

  for (const u of listeners) {
    const fav = live.filter(m => u.genres.includes(m.genre));
    const n = u.demoLogin === 'listener' ? 0 : 2 + Math.floor(r() * 9);
    for (let i = 0; i < n; i++) {
      const ago = Math.floor(r() * 75);
      const at = now - ago * DAY - Math.floor(r() * DAY);
      if (r() < 0.75 && fav.length) {
        const m = pick(r, fav);
        addEntry(u, { kind: 'heard', mixId: m.id, djId: m.djId, date: day(at), rating: r() < 0.8 ? 3 + Math.floor(r() * 5) / 2 : 0, note: pick(r, DIARY_NOTES), at });
      } else {
        const [djName, title] = pick(r, ELSEWHERE);
        addEntry(u, { kind: r() < 0.6 ? 'live' : 'heard', djName, title, date: day(at), rating: 3 + Math.floor(r() * 5) / 2, note: pick(r, DIARY_NOTES), at });
      }
    }
    // Check-ins at past nights they said they were going to.
    for (const e of db.events.filter(x => x.past && db.rsvps.some(v => v.userId === u.id && v.eventId === x.id))) {
      if (u.demoLogin !== 'listener' && r() < 0.35) continue;
      const at = Date.parse(e.date + 'T23:30:00Z');
      addEntry(u, { kind: 'live', eventId: e.id, djId: e.hostId, djName: e.lineup.map(id => db.users.find(x => x.id === id)?.name).filter(Boolean).join(', '), date: e.date, rating: 4 + Math.floor(r() * 3) / 2, note: pick(r, DIARY_NOTES), at, checkin: true });
    }
  }

  // Jordan's diary: the last couple of weeks and some of the month before, for the recap card.
  const jordan = byHandle.jordan;
  if (jordan) {
    const mine = live.filter(m => jordan.genres.includes(m.genre));
    for (let i = 0; i < 9; i++) {
      const ago = i < 5 ? [0, 2, 4, 7, 10][i] : 14 + Math.floor(r() * 18);
      const at = now - ago * DAY - 3600e3 * (2 + i);
      if (i % 3 === 2) { const [djName, title] = ELSEWHERE[i % ELSEWHERE.length]; addEntry(jordan, { kind: 'live', djName, title, date: day(at), rating: 4.5, note: 'Went with Maya and Tyler.', at }); }
      else { const m = mine[(i * 5) % mine.length]; addEntry(jordan, { kind: 'heard', mixId: m.id, djId: m.djId, date: day(at), rating: [5, 4, 4.5, 3.5, 5, 4][i % 6], note: DIARY_NOTES[i % 10], at }); }
    }
  }

  // Lowlight's last night, six days ago, with everything a post-event report shows.
  const lowlight = byHandle.lowlight;
  if (lowlight) {
    const lineup = ['kayla-cuts', 'kade-mercer', 'hudson-heat'].map(h => byHandle[h]).filter(Boolean);
    const id = newId();
    const date = day(now - 6 * DAY);
    const e = {
      id, title: 'Lowlight: Winter Warmer', hostId: lowlight.id, lineup: lineup.map(u => u.id), genre: 'tech-house', date, time: '22:00',
      venue: 'The Railyard', city: 'new-york', ...venueCoords('new-york', id), price: '$25', link: 'https://tickets.example.com/' + id,
      description: 'Three rooms, three DJs, one long night in an old Brooklyn rail yard.', baseGoing: 0, demo: true, past: true, createdAt: now - 30 * DAY,
      views: 3120, qrViews: 214, viaViews: {},
    };
    db.events.push(e);
    const newYorkers = listeners.filter(u => u.city === 'new-york');
    const crowd = db.users.filter(u => u.demo && !u.staff && u.id !== lowlight.id);
    for (const [i, d] of lineup.entries()) e.viaViews[d.id] = 420 - i * 110 + Math.floor(r() * 60);
    // RSVPs: demo listeners plus a believable crowd, spread over the three weeks before, some through each DJ's link.
    for (let i = 0; i < 160; i++) {
      const u = i < newYorkers.length ? newYorkers[i] : pick(r, crowd);
      if (db.rsvps.some(v => v.userId === u.id && v.eventId === id)) continue;
      const via = r() < 0.45 ? pick(r, lineup).id : undefined;
      db.rsvps.push({ userId: u.id, eventId: id, at: now - 6 * DAY - Math.floor(Math.pow(r(), 0.7) * 20 * DAY), ...(via ? { via } : {}) });
    }
    for (let i = 0; i < 240; i++) db.taps.push({ eventId: id, userId: r() < 0.5 ? pick(r, crowd).id : null, via: r() < 0.5 ? pick(r, lineup).id : null, at: now - 6 * DAY - Math.floor(r() * 20 * DAY) });
    e.baseCheckins = 28;
    for (const u of crowd) if (r() < 0.3) db.eventSaves.push({ userId: u.id, eventId: id, at: now - 6 * DAY - Math.floor(r() * 14 * DAY) });
    for (const u of newYorkers) if (r() < 0.7) addEntry(u, { kind: 'live', eventId: id, djName: lineup.map(x => x.name).join(', '), date, rating: 3.5 + Math.floor(r() * 4) / 2, note: pick(r, DIARY_NOTES), at: now - 5 * DAY - Math.floor(r() * DAY), checkin: true });
    // Ticket taps on Lowlight's upcoming nights, some through DJ links.
    for (const ev of db.events.filter(x => x.hostId === lowlight.id && !x.past)) {
      const n = 20 + Math.floor(r() * 90);
      for (let i = 0; i < n; i++) db.taps.push({ eventId: ev.id, userId: null, via: r() < 0.4 && ev.lineup.length ? pick(r, ev.lineup) : null, at: now - Math.floor(r() * 12 * DAY) });
    }
  }

  // Ticket taps for events Kayla Cuts (the demo DJ) plays, some from her own link.
  const kayla = byHandle['kayla-cuts'];
  if (kayla) for (const ev of db.events.filter(x => x.lineup.includes(kayla.id) && x.link)) {
    for (let i = 0; i < 12 + Math.floor(r() * 30); i++) db.taps.push({ eventId: ev.id, userId: null, via: r() < 0.5 ? kayla.id : null, at: now - Math.floor(r() * 10 * DAY) });
  }

  // Jordan's alerts: new mixes and events from DJs they follow.
  if (jordan) {
    const followed = new Set(db.follows.filter(f => f.from === jordan.id).map(f => f.to));
    const mixes = live.filter(m => followed.has(m.djId)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
    const events = db.events.filter(e => !e.past && e.date >= today && followed.has(e.hostId)).slice(0, 3);
    mixes.forEach((m, i) => db.notifications.push({ id: newId(), userId: jordan.id, kind: 'mix', actorId: m.djId, mixId: m.id, at: now - (i * 20 + 30) * 60e3 - i * DAY, read: i > 1 }));
    events.forEach((e, i) => db.notifications.push({ id: newId(), userId: jordan.id, kind: 'event', actorId: e.hostId, eventId: e.id, at: now - (i + 1) * 5 * 3600e3, read: i > 0 }));
    // A group plan for the next New York night, with two guests who answered without an account.
    const next = db.events.filter(e => !e.past && e.city === 'new-york' && e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
    const tyler = byHandle.tyler, maya = byHandle.maya;
    if (next) db.groupPlans.push({
      id: 'demo-plan', eventId: next.id, ownerId: jordan.id, note: 'Who’s in? Pregame at my place from 8.', createdAt: now - 2 * DAY,
      members: [
        { userId: jordan.id, name: jordan.name, status: 'in', at: now - 2 * DAY },
        ...(tyler ? [{ userId: tyler.id, name: tyler.name, status: 'in', at: now - 2 * DAY + 3600e3 }] : []),
        { userId: null, keyHash: 'guest-jess', name: 'Jess', status: 'in', at: now - DAY },
        ...(maya ? [{ userId: maya.id, name: maya.name, status: 'maybe', at: now - DAY + 7200e3 }] : []),
        { userId: null, keyHash: 'guest-sam', name: 'Sam', status: 'out', at: now - 3 * 3600e3 },
      ],
    });
  }
  db.diary.sort((a, b) => a.at - b.at);
}
