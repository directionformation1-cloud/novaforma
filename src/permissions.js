export const ROLE_LABELS = {
  owner: 'Propriétaire',
  administrator: 'Administrateur d’organisation',
  commercial: 'Administratif / commercial',
  pedagogical_quality: 'Responsable pédagogique / qualité',
  trainer: 'Formateur / intervenant',
  learner: 'Apprenant / stagiaire',
  company: 'Entreprise / tuteur',
  funder: 'Financeur (lecture seule)',
}

const ALL_ORGANIZATION_PAGES = new Set([
  'dashboard', 'alerts', 'reports', 'pipeline', 'catalog-requests', 'admissions', 'funding', 'students', 'companies', 'billing',
  'programs', 'references', 'agenda', 'rooms', 'assessments', 'certificates', 'sessions', 'attendance', 'trainers',
  'compliance-dashboard', 'quality', 'quality-actions', 'satisfaction', 'centers', 'company', 'nda', 'qualiopi',
  'uai', 'certification', 'edof', 'compliance', 'deadlines', 'compliance-documents', 'documents', 'messages',
  'audit', 'team', 'settings',
])

const ROLE_PAGES = {
  owner: ALL_ORGANIZATION_PAGES,
  administrator: ALL_ORGANIZATION_PAGES,
  commercial: new Set(['dashboard', 'alerts', 'reports', 'pipeline', 'catalog-requests', 'admissions', 'funding', 'students', 'companies', 'billing', 'documents', 'messages']),
  pedagogical_quality: new Set(['dashboard', 'alerts', 'reports', 'students', 'programs', 'references', 'agenda', 'rooms', 'assessments', 'certificates', 'sessions', 'attendance', 'trainers', 'quality', 'quality-actions', 'satisfaction', 'documents']),
  trainer: new Set(['dashboard', 'agenda', 'assessments', 'sessions', 'attendance', 'documents']),
  learner: new Set(),
  company: new Set(),
  funder: new Set(),
}

export function canAccessPage(role, page) {
  if (page === 'account-requests') return false
  return Boolean(ROLE_PAGES[role]?.has(page))
}

export function firstPageForRole(role) {
  return ROLE_PAGES[role]?.values().next().value || null
}
