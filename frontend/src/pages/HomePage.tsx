// `/`: the approved home page. Until phase 3 it renders the prototype composition unchanged
// (mock data stays inside `src/prototype/`); phase 3 feeds the same sections with API data.
import { PrototypeHome } from '../prototype/PrototypeHome'

export default function HomePage() {
  return <PrototypeHome />
}
