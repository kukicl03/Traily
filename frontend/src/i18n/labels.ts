// Serbian UI labels for API enum values (docs/API.md section 9). The only place they live.
import type {
  Difficulty,
  Gender,
  NotificationType,
  Role,
  RoleRequestStatus,
  Season,
  StartTime,
  StormKind,
  TrailTags,
  TrailType,
  TransitWeather,
} from '../types/api'

export const difficultyLabel: Record<Difficulty, string> = {
  easy: 'Laka',
  medium: 'Srednja',
  hard: 'Zahtevna',
}

export const trailTypeLabel: Record<TrailType, string> = {
  circular: 'Kružna',
  one_way: 'Jednosmerna',
  summit: 'Uspon na vrh',
  ridge: 'Grebenska',
  river: 'Staza uz reku',
}

export const seasonLabel: Record<Season, string> = {
  spring: 'Proleće',
  summer: 'Leto',
  autumn: 'Jesen',
  winter: 'Zima',
  all_year: 'Cele godine',
}

export const startTimeLabel: Record<StartTime, string> = {
  early_morning: 'Rano jutro',
  morning: 'Jutro',
  midday: 'Podne',
  afternoon: 'Popodne',
}

export const transitWeatherLabel: Record<TransitWeather, string> = {
  sunny: 'Sunčano',
  cloudy: 'Oblačno',
  rain: 'Kiša',
  snow: 'Sneg',
  fog: 'Magla',
}

export const tagLabel: Record<keyof TrailTags, string> = {
  is_marked: 'Markirana',
  has_water_source: 'Izvor vode',
  has_mountain_hut: 'Planinarski dom',
  kid_friendly: 'Pogodno za decu',
  pets_allowed: 'Dozvoljeni ljubimci',
}

/** WMO weather codes (Open-Meteo `weather_code`) to a short Serbian description. */
export function weatherCodeLabel(code: number): string {
  if (code === 0) return 'Vedro'
  if (code === 1) return 'Pretežno vedro'
  if (code === 2) return 'Delimično oblačno'
  if (code === 3) return 'Oblačno'
  if (code === 45 || code === 48) return 'Magla'
  if (code >= 51 && code <= 57) return 'Rosulja'
  if (code >= 61 && code <= 67) return 'Kiša'
  if (code >= 71 && code <= 77) return 'Sneg'
  if (code >= 80 && code <= 82) return 'Pljuskovi'
  if (code === 85 || code === 86) return 'Snežni pljuskovi'
  if (code >= 95) return 'Grmljavina'
  return 'Promenljivo'
}

export const roleLabel: Record<Role, string> = {
  hiker: 'Planinar',
  author: 'Autor',
  admin: 'Administrator',
}

export const genderLabel: Record<Gender, string> = {
  male: 'Muški',
  female: 'Ženski',
  other: 'Drugo',
}

export const notificationTypeLabel: Record<NotificationType, string> = {
  new_transit: 'Novi prelazak',
  storm_warning: 'Upozorenje o nevremenu',
  role_decision: 'Odluka o ulozi',
}

export const stormKindLabel: Record<StormKind, string> = {
  thunderstorm: 'Grmljavina',
  strong_wind: 'Jak vetar',
  heavy_precipitation: 'Obilne padavine',
}

export const roleRequestStatusLabel: Record<RoleRequestStatus, string> = {
  pending: 'Na čekanju',
  approved: 'Odobren',
  rejected: 'Odbijen',
}
