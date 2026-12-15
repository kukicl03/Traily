// "Zabeležite prelazak" on the home page. The form needs a trail, so it lives on the trail page;
// here the section says what a transit records and leads to the register.
import { paths } from '../../app/paths'
import { transitPhoto } from '../../content/photos'
import { ButtonLinkTo } from '../../components/ui/Button'
import { SectionHeading } from '../../components/ui/SectionHeading'

const recorded = [
  ['Datum', 'Dan kada ste prešli stazu.'],
  ['Vreme prelaska', 'Od polaska do povratka, sa pauzama. Na primer 4\u00a0h i 12\u00a0min.'],
  ['Distanca', 'Koliko ste stvarno prešli, u kilometrima.'],
  ['Vremenski uslovi', 'Sunčano, oblačno, kiša, sneg ili magla.'],
  ['Fotografija', 'Jedna slika sa staze, ako je imate.'],
]

export function TransitSection() {
  return (
    <section id="prelasci" aria-labelledby="prelazak-naslov" className="py-16 md:py-24">
      <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <figure className="relative hidden lg:block">
          <img
            src={transitPhoto.src}
            alt={transitPhoto.alt}
            width={transitPhoto.width}
            height={transitPhoto.height}
            loading="lazy"
            className="aspect-[4/5] w-full rounded-tag object-cover"
          />
        </figure>

        <div className="lg:self-center">
          <SectionHeading id="prelazak-naslov">Zabeležite prelazak</SectionHeading>
          <p className="mt-3 text-lead text-ink-muted">
            Vaše vreme ulazi u listu prelazaka staze, a najbrži prelazak postaje rekord.
          </p>
          <dl className="mt-8 divide-y divide-line border-y border-line">
            {recorded.map(([term, text]) => (
              <div key={term} className="grid gap-1 py-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-6">
                <dt className="font-bold text-forest">{term}</dt>
                <dd className="text-ink-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <ButtonLinkTo to={paths.trails} variant="primary" className="mt-8">
            Izaberite stazu
          </ButtonLinkTo>
        </div>
      </div>
    </section>
  )
}
