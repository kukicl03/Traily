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

// ---------------------------------------------------------------------------
// Users, auth, role requests (API.md §2–§4)

export type Gender = 'male' | 'female' | 'other'
export type RoleRequestStatus = 'pending' | 'approved' | 'rejected'

export interface User extends UserSummary {
  email: string
  birth_date: string
  gender: Gender
  country: string
  street: string
  street_number: string
  role: Role
  created_at: string
}

export interface RegisterInput {
  first_name: string
  last_name: string
  email: string
  password: string
  birth_date: string
  gender: Gender
  country: string
  street: string
  street_number: string
}

/** Body of `PUT /users/me`: register fields without `password`, plus the profile image. */
export type ProfileInput = Omit<RegisterInput, 'password'> & { profile_image_url: string | null }

export interface LoginInput {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  user: User
}

export interface PasswordChangeInput {
  current_password: string
  new_password: string
}

export interface UploadResponse {
  url: string
}

export interface RoleRequest {
  id: number
  user: UserSummary & { email: string }
  status: RoleRequestStatus
  rejection_reason: string | null
  created_at: string
  decided_at: string | null
}

// ---------------------------------------------------------------------------
// Pagination (API.md §1)

export interface Paginated<T> {
  items: T[]
  page: number
  per_page: number
  total: number
}

export interface PageParams {
  page?: number
  per_page?: number
}

// ---------------------------------------------------------------------------
// Trails, ratings, comments, authors (API.md §2, §6)

export interface TrailInput {
  name: string
  mountain_range_id: number
  trail_type: TrailType
  difficulty: Difficulty
  length_km: number
  total_ascent_m: number
  highest_point_m: number
  peak_latitude: number
  peak_longitude: number
  recommended_season: Season
  recommended_start_time: StartTime
  estimated_duration_min: number
  group_size_min: number
  group_size_max: number
  equipment: string
  steps: string[]
  image_url?: string | null
  tags: Partial<TrailTags>
}

/** Query for `GET /trails` (API.md §6). */
export interface TrailListParams extends PageParams {
  search?: string
  mountain_range_id?: number
  difficulty?: Difficulty
  trail_type?: TrailType
  author_id?: number
  sort?: TrailSort
}

export interface RatingResult {
  average_rating: number | null
  rating_count: number
  my_rating: number | null
}

export interface Comment {
  id: number
  trail_id: number
  user: UserSummary
  title: string
  text: string
  image_url: string | null
  created_at: string
}

export interface CommentInput {
  title: string
  text: string
  image_url?: string | null
}

export interface TopAuthor {
  author: UserSummary
  average_rating: number | null
  trails_count: number
}

export interface AuthorProfile {
  author: UserSummary & { country: string }
  joined_at: string
  trails_count: number
  average_rating: number | null
  highest_peak: { trail_id: number; trail_name: string; highest_point_m: number } | null
  trails: TrailListItem[]
}

// ---------------------------------------------------------------------------
// Transits and notifications (API.md §7)

export interface TransitInput {
  date: string
  duration_minutes: number
  distance_km: number
  weather: TransitWeather
  image_url?: string | null
}

/** `GET /trails/{id}/transits`: paginated list plus the fastest transit. */
export interface TrailTransitsPage extends Paginated<Transit> {
  record: Transit | null
}

export type NotificationType = 'new_transit' | 'storm_warning' | 'role_decision'
export type StormKind = 'thunderstorm' | 'strong_wind' | 'heavy_precipitation'

interface NotificationBase {
  id: number
  /** Server text (English/Serbian mix): never shown; the UI builds Serbian text from `type` + `data`. */
  title: string
  message: string
  trail_id: number | null
  is_read: boolean
  created_at: string
}

export type Notification =
  | (NotificationBase & { type: 'new_transit'; data: { transit_id: number; user: UserSummary } })
  | (NotificationBase & { type: 'storm_warning'; data: { storm_kind: StormKind } & Record<string, unknown> })
  | (NotificationBase & {
      type: 'role_decision'
      data: { status: Exclude<RoleRequestStatus, 'pending'>; rejection_reason?: string | null }
    })

export interface NotificationsPage extends Paginated<Notification> {
  unread_count: number
}

// ---------------------------------------------------------------------------
// Admin (API.md §5)

export interface AdminUserParams extends PageParams {
  role?: Role
  search?: string
}

export interface AdminStats {
  users_total: number
  hikers: number
  authors: number
  trails_total: number
}

export type ReportStatus = 'pending' | 'done' | 'failed'
