// Photographs used by app pages. Wikimedia Commons, CC BY-SA 4.0; credited in the footer line
// (`photoCredits`), never under the image (DESIGN.md §7). Trail photographs come from the API.
export const heroPhoto = {
  src: '/images/rtanj-sa-tupiznice.jpg',
  alt: 'Vrh Rtnja iznad mora oblaka u svitanje, pogled sa Tupižnice',
  /** What the picture shows; `rangeName` matches the seeded mountain range. */
  pictured: { peak: 'Šiljak', rangeName: 'Rtanj', heightM: 1565 },
  credit: {
    title: 'Rtanj sa Tupižnice',
    author: 'Murder213pn',
    url: 'https://commons.wikimedia.org/wiki/File:Rtanj_sa_Tupiznice.jpg',
  },
}

export const authPhoto = {
  src: '/images/staza-ka-tremu.jpg',
  alt: 'Planinar sa rancem na šumskoj stazi prema Tremu na Suvoj planini',
  width: 1280,
  height: 853,
  credit: {
    title: 'Staza ka Tremu',
    author: 'Viktorija Jovanović',
    url: 'https://commons.wikimedia.org/wiki/File:Trek_to_Trem_Peak,_Suva_Planina_01.jpg',
  },
}

/** The same picture next to "Zabeležite prelazak" on the home page. */
export const transitPhoto = authPhoto

export const photoCredits = [heroPhoto.credit, authPhoto.credit]
