// DEMO DATA, not verified trail information. Do not plan a hike with it.
// Real: place names, the photographs (src/content/demoTrailPhotos.json) and the heights of named
// peaks. Made up for demonstration: lengths, ascents, durations, steps, equipment, ratings, the
// coordinates (approximate) and every other figure.
//
// Field order: name, range, type, difficulty, km, ascent, highest point, [lat, lon], minutes,
// season, start, group, tags, photo, steps, ratings (one per demo hiker, 0 = none).

/** Ends `equipment` of every demo trail, so readers see it and the script recognises its own rows. */
export const DEMO_MARK = 'Demonstracioni podaci, nisu za planiranje ture.'

const tagNames = {
  m: 'is_marked',
  v: 'has_water_source',
  d: 'has_mountain_hut',
  k: 'kid_friendly',
  p: 'pets_allowed',
}

const gear = {
  easy: 'Udobne patike ili cipele, litar vode.',
  medium: 'Planinarske cipele, dva litra vode, jakna za vetar.',
  hard: 'Planinarske cipele, štapovi, tri litra vode, topao sloj i čeona lampa.',
}

// prettier-ignore
const rows = [
  ['Šar planina – uspon na Ljuboten', 'Šar planina', 'summit', 'hard', 15.4, 1180, 2498, [42.202, 21.125], 480, 'summer', 'early_morning', [3, 8], 'md', 'ljuboten',
    ['Planinarski dom ispod Ljubotena', 'Travnate padine do sedla', 'Kameniti greben do vrha', 'Povratak istim putem'], [5, 5, 4, 0]],
  ['Prokletije – Volušnica iz doline Grebaje', 'Prokletije', 'ridge', 'hard', 12.6, 1060, 1879, [42.505, 19.800], 420, 'summer', 'early_morning', [2, 8], 'mv', 'volusnica',
    ['Dolina Grebaje', 'Strm uspon kroz bukovu šumu', 'Katun i izvor', 'Greben Volušnice'], [5, 5, 5, 5]],
  ['Zlatar – kroz smrčevu šumu', 'Zlatar', 'circular', 'easy', 7.8, 240, 1420, [43.390, 19.830], 150, 'all_year', 'morning', [1, 15], 'mkp', 'zlatar',
    ['Parking kod hotela na Zlataru', 'Šumski put kroz smrče', 'Proplanak sa klupama', 'Povratak drugim krakom'], [4, 0, 3, 0]],
  ['Zlatar – iznad kanjona Uvca', 'Zlatar', 'one_way', 'medium', 9.3, 420, 1247, [43.400, 19.950], 210, 'spring', 'morning', [2, 12], 'm', 'uvac',
    ['Selo na obodu kanjona', 'Livade iznad litica', 'Vidikovac nad kanjonom'], [5, 4, 5, 4]],
  ['Golija – od Rudna ka Brzoviku', 'Golija', 'one_way', 'medium', 13.2, 510, 1430, [43.430, 20.480], 285, 'autumn', 'morning', [2, 10], 'vp', 'golija',
    ['Centar sela Rudno', 'Pašnjaci i drvene ograde', 'Rub četinarske šume', 'Brzovik'], [4, 4, 0, 0]],
  ['Divčibare – Kraljev sto', 'Divčibare (Maljen)', 'summit', 'easy', 6.4, 190, 1103, [44.122, 20.000], 120, 'all_year', 'midday', [1, 20], 'mkp', null,
    ['Centar Divčibara', 'Borova šuma', 'Najviši vrh Maljena'], [3, 0, 0, 0]],
  ['Divčibare – zimska staza obroncima Maljena', 'Divčibare (Maljen)', 'ridge', 'medium', 10.1, 380, 1050, [44.110, 19.990], 240, 'winter', 'morning', [2, 8], 'md', 'maljen',
    ['Polazak sa Divčibara', 'Otvoreni greben', 'Vidikovac ka jugu', 'Silazak kroz borove'], [4, 5, 0, 4]],
  ['Zlatibor – kružna preko pašnjaka', 'Zlatibor', 'circular', 'easy', 11.5, 260, 1180, [43.690, 19.720], 195, 'spring', 'morning', [1, 20], 'mkp', 'zlatibor',
    ['Ivica naselja', 'Pašnjaci sa konjima', 'Blagi greben', 'Povratak kroz borovu šumu'], [4, 4, 5, 0]],
  ['Zlatibor – uz potok do vodopada Gostilje', 'Zlatibor', 'river', 'easy', 4.2, 130, 810, [43.660, 19.840], 80, 'spring', 'midday', [1, 25], 'mvkp', 'gostilje',
    ['Ulaz u park', 'Staza uz potok i drvene mostiće', 'Vodopad Gostilje'], [5, 4, 4, 5]],
  ['Zlatibor – uspon na Tornik', 'Zlatibor', 'summit', 'medium', 12.3, 520, 1496, [43.659, 19.641], 255, 'summer', 'morning', [2, 12], 'md', 'tornik',
    ['Ribničko jezero', 'Šumska staza ispod žičare', 'Najviši vrh Zlatibora'], [4, 3, 4, 0]],
  ['Fruška gora – Stražilovo, staza iz Velike Remete', 'Fruška gora', 'one_way', 'easy', 8.9, 280, 420, [45.169, 19.918], 170, 'spring', 'midday', [1, 20], 'mdkp', 'strazilovo',
    ['Velika Remeta', 'Hrastova i lipova šuma', 'Silazak u dolinu Stražilova'], [4, 4, 4, 3]],
  ['Fruška gora – šumskim putem ka Crvenom čotu', 'Fruška gora', 'summit', 'medium', 14.8, 460, 539, [45.152, 19.711], 270, 'autumn', 'morning', [1, 15], 'mvp', 'fruska-gora',
    ['Iriški venac', 'Šumski put grebenom', 'Crveni čot, najviša tačka Fruške gore'], [4, 0, 4, 0]],
  ['Tara – obalom jezera Zaovine', 'Tara', 'circular', 'easy', 10.7, 210, 980, [43.870, 19.410], 190, 'summer', 'morning', [1, 15], 'kp', 'zaovine',
    ['Brana na jezeru', 'Obala i zatoni', 'Zaseok iznad jezera'], [5, 4, 0, 4]],
  ['Tara – vidikovac Banjska stena', 'Tara', 'one_way', 'easy', 6.1, 150, 1065, [43.955, 19.400], 110, 'all_year', 'morning', [1, 25], 'mkp', 'banjska-stena',
    ['Mitrovac', 'Šumski put kroz omorike', 'Vidikovac nad Perućcem i kanjonom Drine'], [5, 5, 5, 4]],
  ['Kopaonik – zimska kružna staza', 'Kopaonik', 'circular', 'medium', 9.6, 340, 1760, [43.290, 20.810], 230, 'winter', 'morning', [2, 10], 'md', 'kopaonik',
    ['Polazak iz centra', 'Šuma pod snegom', 'Vidikovac', 'Povratak skijaškom stazom'], [4, 4, 0, 0]],
  ['Kopaonik – Pančićev vrh', 'Kopaonik', 'summit', 'medium', 8.8, 390, 2017, [43.269, 20.824], 200, 'summer', 'morning', [1, 15], 'mdv', 'pancicev-vrh',
    ['Suvo Rudište', 'Otvoreni greben', 'Najviši vrh Kopaonika'], [5, 4, 4, 4]],
  ['Suva planina – ispod stena u jesen', 'Suva planina', 'ridge', 'hard', 17.6, 1090, 1680, [43.190, 22.160], 450, 'autumn', 'early_morning', [2, 8], 'md', 'suva-planina',
    ['Bojanine vode', 'Bukova šuma ispod stena', 'Izlazak na greben', 'Povratak kroz šumu'], [5, 4, 5, 0]],
  ['Suva planina – uspon na Trem', 'Suva planina', 'summit', 'hard', 13.9, 1010, 1810, [43.184, 22.175], 390, 'autumn', 'early_morning', [2, 10], 'md', 'trem',
    ['Bojanine vode', 'Strma šumska staza', 'Greben sa pogledom na Niš', 'Trem, najviši vrh'], [5, 5, 4, 5]],
  ['Rtanj – pogled sa puta ka vrhu', 'Rtanj', 'one_way', 'medium', 7.2, 560, 1180, [43.775, 21.910], 180, 'spring', 'early_morning', [1, 12], 'mp', 'rtanj-pogled',
    ['Selo Rtanj', 'Livade sa čajem', 'Vidikovac na istočnoj padini'], [4, 0, 0, 0]],
  ['Rtanj – uspon na Šiljak', 'Rtanj', 'summit', 'hard', 11.2, 980, 1565, [43.776, 21.893], 330, 'spring', 'early_morning', [2, 12], 'm', 'rtanj-siljak',
    ['Selo Rtanj', 'Serpentine uz istočnu padinu', 'Kameniti završni uspon', 'Šiljak i ostaci kapele'], [5, 5, 4, 5]],
  ['Stara planina – ka stenama Babinog zuba', 'Stara planina', 'ridge', 'medium', 7.5, 310, 1758, [43.376, 22.619], 165, 'summer', 'morning', [1, 15], 'mdk', 'babin-zub',
    ['Planinarski dom Babin zub', 'Livade sa borovnicom', 'Stene Babinog zuba'], [5, 4, 4, 0]],
  ['Stara planina – uspon na Midžor sa Babinog zuba', 'Stara planina', 'summit', 'medium', 14.5, 820, 2169, [43.395, 22.678], 360, 'summer', 'early_morning', [2, 12], 'mdv', 'midzor',
    ['Planinarski dom Babin zub', 'Greben preko pašnjaka', 'Sedlo ispod vrha', 'Midžor, najviši vrh Stare planine'], [5, 5, 5, 4]],
]

export const demoTrails = rows.map(
  ([name, range, trail_type, difficulty, length_km, total_ascent_m, highest_point_m, peak, minutes, season, start, group, tags, photo, steps, ratings]) => ({
    range,
    photo,
    ratings,
    body: {
      name,
      trail_type,
      difficulty,
      length_km,
      total_ascent_m,
      highest_point_m,
      peak_latitude: peak[0],
      peak_longitude: peak[1],
      recommended_season: season,
      recommended_start_time: start,
      estimated_duration_min: minutes,
      group_size_min: group[0],
      group_size_max: group[1],
      equipment: `${gear[difficulty]} ${DEMO_MARK}`,
      steps,
      tags: Object.fromEntries(Object.entries(tagNames).map(([key, tag]) => [tag, tags.includes(key)])),
    },
  }),
)
