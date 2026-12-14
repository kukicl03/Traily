/**
 * TEMPORARY PROTOTYPE DATA. Delete this folder when the API integration starts.
 *
 * Shapes follow docs/API.md exactly so the components can later receive real responses
 * unchanged. Values are illustrative; nothing here comes from the backend.
 * Photographs: Wikimedia Commons, CC BY-SA 4.0 (credits in `photoCredits` and the footer).
 */
import type { MountainRange, TrailDetail, TrailListItem, Transit, UserSummary, Weather } from '../types/api'

const photo = (file: string) => `/prototype/photos/${file}`

export const heroPhoto = {
  src: photo('rtanj-tupiznica.jpg'),
  alt: 'Vrh Rtnja iznad mora oblaka u svitanje, pogled sa Tupižnice',
}

export const transitPhoto = {
  src: photo('trem-staza-sumom.jpg'),
  alt: 'Planinar sa rancem na šumskoj stazi prema Tremu na Suvoj planini',
}

export const photoCredits = [
  { title: 'Rtanj sa Tupižnice', author: 'Murder213pn', url: 'https://commons.wikimedia.org/wiki/File:Rtanj_sa_Tupiznice.jpg' },
  { title: 'Midžor', author: 'Ivan Medenica', url: 'https://commons.wikimedia.org/wiki/File:Mid%C5%BEor_Stara_planina.jpg' },
  { title: 'Rtanj u svitanje', author: 'Anton Zelenov', url: 'https://commons.wikimedia.org/wiki/File:Rtanj_mountain_at_sunrise.jpg' },
  { title: 'Suva planina', author: 'Viktorija Jovanović', url: 'https://commons.wikimedia.org/wiki/File:Trek_to_Trem_Peak,_Suva_Planina_02.jpg' },
  { title: 'Staza ka Tremu', author: 'Viktorija Jovanović', url: 'https://commons.wikimedia.org/wiki/File:Trek_to_Trem_Peak,_Suva_Planina_01.jpg' },
  { title: 'Kopaonik', author: 'Kristina Vuck', url: 'https://commons.wikimedia.org/wiki/File:Nacionalni_park_Kopaonik_04.jpg' },
]

export const mountainRanges: MountainRange[] = [
  { id: 1, name: 'Stara planina' },
  { id: 2, name: 'Kopaonik' },
  { id: 3, name: 'Tara' },
  { id: 4, name: 'Zlatibor' },
  { id: 5, name: 'Suva planina' },
  { id: 6, name: 'Rtanj' },
]

const range = (id: number) => mountainRanges.find((r) => r.id === id)!

const authors: Record<string, UserSummary> = {
  ana: { id: 7, first_name: 'Ana', last_name: 'Jović', profile_image_url: null },
  milos: { id: 11, first_name: 'Miloš', last_name: 'Stevanović', profile_image_url: null },
  jelena: { id: 15, first_name: 'Jelena', last_name: 'Marković', profile_image_url: null },
  dusan: { id: 21, first_name: 'Dušan', last_name: 'Ilić', profile_image_url: null },
}

export const currentUser: UserSummary = authors.ana
export const unreadNotifications = 3

export const trails: TrailListItem[] = [
  {
    id: 12,
    name: 'Stara planina – uspon na Midžor sa Babinog zuba',
    mountain_range: range(1),
    author: authors.milos,
    trail_type: 'summit',
    difficulty: 'medium',
    length_km: 14.5,
    total_ascent_m: 820,
    highest_point_m: 2169,
    estimated_duration_min: 360,
    image_url: photo('midzor.jpg'),
    average_rating: 4.8,
    rating_count: 46,
    favorites_count: 132,
  },
  {
    id: 18,
    name: 'Rtanj – Šiljak iz sela Rtanj',
    mountain_range: range(6),
    author: authors.jelena,
    trail_type: 'summit',
    difficulty: 'medium',
    length_km: 11.2,
    total_ascent_m: 940,
    highest_point_m: 1565,
    estimated_duration_min: 300,
    image_url: photo('rtanj-svitanje.jpg'),
    average_rating: 4.7,
    rating_count: 39,
    favorites_count: 118,
  },
  {
    id: 24,
    name: 'Suva planina – Trem iz Bojaninih voda',
    mountain_range: range(5),
    author: authors.dusan,
    trail_type: 'ridge',
    difficulty: 'hard',
    length_km: 16.4,
    total_ascent_m: 1150,
    highest_point_m: 1810,
    estimated_duration_min: 450,
    image_url: photo('suva-planina.jpg'),
    average_rating: 4.6,
    rating_count: 27,
    favorites_count: 94,
  },
  {
    id: 31,
    name: 'Kopaonik – Pančićev vrh sa Jankove bare',
    mountain_range: range(2),
    author: authors.ana,
    trail_type: 'one_way',
    difficulty: 'easy',
    length_km: 9.4,
    total_ascent_m: 410,
    highest_point_m: 2017,
    estimated_duration_min: 210,
    image_url: photo('kopaonik.jpg'),
    average_rating: 4.4,
    rating_count: 31,
    favorites_count: 87,
  },
  {
    id: 37,
    name: 'Tara – vidikovac Banjska stena iz Mitrovca',
    mountain_range: range(3),
    author: authors.jelena,
    trail_type: 'one_way',
    difficulty: 'easy',
    length_km: 12.8,
    total_ascent_m: 260,
    highest_point_m: 1065,
    estimated_duration_min: 240,
    image_url: null,
    average_rating: 4.5,
    rating_count: 22,
    favorites_count: 76,
  },
  {
    id: 42,
    name: 'Zlatibor – kružna staza preko Tornika',
    mountain_range: range(4),
    author: authors.milos,
    trail_type: 'circular',
    difficulty: 'medium',
    length_km: 15.6,
    total_ascent_m: 640,
    highest_point_m: 1496,
    estimated_duration_min: 330,
    image_url: null,
    average_rating: 4.2,
    rating_count: 18,
    favorites_count: 51,
  },
]

export const featuredTrail: TrailDetail = {
  ...trails[0],
  peak_latitude: 43.3958,
  peak_longitude: 22.6772,
  recommended_season: 'summer',
  recommended_start_time: 'early_morning',
  group_size_min: 2,
  group_size_max: 8,
  equipment: 'Planinarske cipele, štapovi, 2 l vode po osobi, vetrovka i kapa i u julu.',
  steps: [
    'Babin zub – Golema čuka, šumskim putem uz markacije (1 h)',
    'Golema čuka – sedlo pod Midžorom, otvorenim grebenom (1 h 30 min)',
    'Sedlo – vrh Midžor, strm uspon poslednjih 300 m (45 min)',
    'Povratak istim putem do Babinog zuba (2 h 30 min)',
  ],
  tags: {
    is_marked: true,
    has_water_source: false,
    has_mountain_hut: true,
    kid_friendly: false,
    pets_allowed: true,
  },
  followers_count: 64,
  my_rating: null,
  is_favorite: false,
  is_following: true,
  can_edit: false,
  created_at: '2026-03-04T09:12:00+00:00',
  updated_at: '2026-11-20T17:40:00+00:00',
}

export const featuredRecord: Transit = {
  id: 91,
  trail_id: 12,
  trail_name: featuredTrail.name,
  user: authors.dusan,
  date: '2026-08-14',
  duration_minutes: 252,
  distance_km: 14.2,
  weather: 'sunny',
  image_url: null,
  created_at: '2026-08-14T18:02:00+00:00',
}

export const featuredTransitCount = 213

/** Weather for the featured trail in each of the three states the API can return. */
export const weatherByStatus: Record<Weather['status'], Weather> = {
  live: {
    status: 'live',
    fetched_at: '2026-12-15T08:30:00+00:00',
    current: { temperature_c: -6.4, wind_kmh: 38, precipitation_mm: 0.4, visibility_m: 6000 },
    daily: [
      { date: '2026-12-16', temperature_min_c: -9.1, temperature_max_c: -3.2, precipitation_mm: 4.6, wind_max_kmh: 52, weather_code: 73 },
      { date: '2026-12-17', temperature_min_c: -11.4, temperature_max_c: -5.0, precipitation_mm: 0.8, wind_max_kmh: 71, weather_code: 3 },
      { date: '2026-12-18', temperature_min_c: -7.8, temperature_max_c: -1.6, precipitation_mm: 0, wind_max_kmh: 24, weather_code: 1 },
    ],
  },
  stale: {
    status: 'stale',
    fetched_at: '2026-12-15T04:00:00+00:00',
    current: { temperature_c: -5.1, wind_kmh: 31, precipitation_mm: 0.2, visibility_m: 8000 },
    daily: [
      { date: '2026-12-15', temperature_min_c: -8.0, temperature_max_c: -2.9, precipitation_mm: 2.1, wind_max_kmh: 44, weather_code: 71 },
      { date: '2026-12-16', temperature_min_c: -9.1, temperature_max_c: -3.2, precipitation_mm: 4.6, wind_max_kmh: 52, weather_code: 73 },
      { date: '2026-12-17', temperature_min_c: -11.4, temperature_max_c: -5.0, precipitation_mm: 0.8, wind_max_kmh: 71, weather_code: 3 },
    ],
  },
  unavailable: { status: 'unavailable', fetched_at: null, current: null, daily: null },
}
