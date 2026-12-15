import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { formatInt } from '../../lib/format'
import type { AuthorProfile } from '../../types/api'

const tones = {
  paper: {
    label: 'text-ink-muted',
    figure: 'text-[56px] text-forest',
    unit: 'text-lead text-ink-muted',
    link: 'text-forest hover:decoration-2',
  },
  forest: {
    label: 'text-paper/75',
    figure: 'text-[84px] text-lime md:text-[136px]',
    unit: 'text-[26px] text-paper',
    link: 'text-paper decoration-paper/40 hover:decoration-paper',
  },
}

/** The one large figure of a profile (SPEC §3.8): from the author's recorded crossings. */
export function HighestPeak({ peak, tone = 'paper' }: { peak: AuthorProfile['highest_peak']; tone?: 'paper' | 'forest' }) {
  const look = tones[tone]
  return (
    <div>
      <p className={`text-caption font-bold ${look.label}`}>Najviši osvojeni vrh</p>
      {peak ? (
        <>
          <p className={`display tnum mt-3 leading-[0.85] whitespace-nowrap ${look.figure}`}>
            {formatInt(peak.highest_point_m)}
            <span className={`ml-2 font-sans font-semibold tracking-normal ${look.unit}`}>m</span>
          </p>
          <p className={`mt-4 text-small ${look.label}`}>
            Na stazi{' '}
            <Link to={paths.trail(peak.trail_id)} className={`font-semibold wrap-break-word underline underline-offset-4 ${look.link}`}>
              {peak.trail_name}
            </Link>
          </p>
        </>
      ) : (
        <p className={`mt-2 max-w-[34ch] ${look.label}`}>Još nema zabeleženih prelazaka.</p>
      )}
    </div>
  )
}
