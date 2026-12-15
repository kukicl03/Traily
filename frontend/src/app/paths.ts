// Route paths (IMPLEMENTATION_PLAN.md §4) in one place, so links never hand-build URLs.
// Phase 1 registers only `/` and the 404; each later phase registers its own pages.
export const paths = {
  home: '/',
  trails: '/staze',
  trail: (id: number) => `/staze/${id}`,
  trailNew: '/staze/nova',
  trailEdit: (id: number) => `/staze/${id}/izmena`,
  myTrails: '/moje-staze',
  author: (id: number) => `/autori/${id}`,
  login: '/prijava',
  register: '/registracija',
  profile: '/profil',
  journal: '/dnevnik',
  favorites: '/omiljene',
  followed: '/pracene',
  becomeAuthor: '/postani-autor',
  notifications: '/obavestenja',
  admin: '/admin',
  adminUsers: '/admin/korisnici',
  adminRoleRequests: '/admin/zahtevi',
} as const
