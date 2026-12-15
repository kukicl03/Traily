// Route paths (IMPLEMENTATION_PLAN.md §4) in one place, so links never hand-build URLs.
// The pages themselves are registered in `router.tsx`.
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
  adminReports: '/admin/izvestaji',
} as const
