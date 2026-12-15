import { Cloud, CloudFog, CloudRain, CloudSnow, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { TransitWeather } from '../../types/api'

/** Icons for the weather of a crossing (labels: `transitWeatherLabel`). */
export const transitWeatherIcon: Record<TransitWeather, LucideIcon> = {
  sunny: Sun,
  cloudy: Cloud,
  rain: CloudRain,
  snow: CloudSnow,
  fog: CloudFog,
}
