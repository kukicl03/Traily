import photos from '../../content/demoTrailPhotos.json'

/**
 * Development builds only: says that trails written by `npm run demo:seed` are demonstration data
 * and credits their photographs, as their licences require (the API has no field for it).
 */
export function DemoDataNote() {
  return (
    <details className="border-t border-paper/15 text-caption text-paper/60">
      <summary className="wrap min-h-11 cursor-pointer py-3 hover:text-paper">
        Razvojna verzija: demonstracione staze nisu proverene i nisu za planiranje ture. Izvori njihovih fotografija
      </summary>
      <ul className="wrap grid gap-x-10 pb-6 md:grid-cols-2 lg:grid-cols-3">
        {Object.values(photos).map((p) => (
          <li key={p.source} className="py-1">
            <a
              href={p.source}
              className="inline-block py-1 underline underline-offset-2 hover:text-paper"
              rel="noopener noreferrer"
              target="_blank"
            >
              {p.title}
            </a>{' '}
            ({p.author}, {p.license})
          </li>
        ))}
      </ul>
    </details>
  )
}
