// Shapes from docs/API.md section 2. Field names match the contract exactly (snake_case).

export type Role = 'hiker' | 'author' | 'admin'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type TrailType = 'circular' | 'one_way' | 'summit' | 'ridge' | 'river'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all_year'
export type StartTime = 'early_morning' | 'morning' | 'midday' | 'afternoon'
export type TransitWeather = 'sunny' | 'cloudy' | 'rain' | 'snow' | 'fog'
export type TrailSort = 'newest' | 'rating' | 'favorites'

export interface UserSummary {
  id: number
  first_name: string
  last_name: string
  profile_image_url: string | null
}

export interface MountainRange {
  id: number
  name: string
}

export interface TrailTags {
  is_marked: boolean
  has_water_source: boolean
  has_mountain_hut: boolean
  kid_friendly: boolean
  pets_allowed: boolean
}

export interface TrailListItem {
  id: number
  name: string
  mountain_range: MountainRange
  author: UserSummary
  trail_type: TrailType
  difficulty: Difficulty
  length_km: number
  total_ascent_m: number
  highest_point_m: number
  estimated_duration_min: number
  image_url: string | null
  average_rating: number | null
  rating_count: number
  favorites_count: number
}

export interface TrailDetail extends TrailListItem {
  peak_latitude: number
  peak_longitude: number
  recommended_season: Season
  recommended_start_time: StartTime
  group_size_min: number
  group_size_max: number
  equipment: string
  steps: string[]
  tags: TrailTags
  followers_count: number
  my_rating: number | null
  is_favorite: boolean
  is_following: boolean
  can_edit: boolean
  created_at: string
  updated_at: string
}

export interface Transit {
  id: number
  trail_id: number
  trail_name: string
  user: UserSummary
  date: string
  duration_minutes: number
  distance_km: number
  weather: TransitWeather
  image_url: string | null
  created_at: string
}

export type WeatherStatus = 'live' | 'stale' | 'unavailable'

export interface WeatherCurrent {
  temperature_c: number
  wind_kmh: number
  precipitation_mm: number
  visibility_m: number
}

export interface WeatherDay {
  date: string
  temperature_min_c: number
  temperature_max_c: number
  precipitation_mm: number
  wind_max_kmh: number
  weather_code: number
}

export interface Weather {
  status: WeatherStatus
  fetched_at: string | null
  current: WeatherCurrent | null
  daily: WeatherDay[] | null
}
