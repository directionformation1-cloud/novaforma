import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'
import { buildSteps, STEP_BY_KEY } from './workflow'

const AuthContext = createContext(null)
const AppContext = createContext(null)
const TODAY_ISO = new Date().toISOString().slice(0, 10)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [recoveryMode, setRecoveryMode] = useState(() =>
    window.location.pathname === '/reset-password'
    || (window.location.pathname !== '/accept-invitation'
      && new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'),
  )

  const hydrateUser = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(null)
      return
    }
    const [{ data: profile }, { data: membership }, { data: request }] = await Promise.all([
      supabase.from('profiles').select('full_name, is_platform_admin').eq('id', authUser.id).maybeSingle(),
      supabase.from('organization_members').select('organization_id, role, organizations(name)').eq('user_id', authUser.id).limit(1).maybeSingle(),
      supabase.from('account_requests').select('status, rejection_reason, suspension_reason, organization_id, organization_name, phone, onboarding_completed_at, email_verified_at, invitation_accepted_at, invitation_error').eq('auth_user_id', authUser.id).maybeSingle(),
    ])
    const name = profile?.full_name || authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Utilisateur'
    const role = membership?.role || 'unauthorized'
    setUser({
      id: authUser.id,
      email: authUser.email,
      name,
      avatar: name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'FP',
      color: '#6d5dfc',
      organizationId: membership?.organization_id || null,
      organization: membership?.organizations?.name || request?.organization_name || 'Mon organisme',
      requestedOrganizationName: request?.organization_name || authUser.user_metadata?.organization_name || '',
      phone: request?.phone || authUser.user_metadata?.phone || '',
      role,
      isPlatformAdmin: Boolean(profile?.is_platform_admin),
      accountStatus: request?.status || 'pending',
      rejectionReason: request?.rejection_reason || '',
      suspensionReason: request?.suspension_reason || '',
      emailVerified: Boolean(authUser.email_confirmed_at || request?.email_verified_at),
      invitationAccepted: Boolean(request?.invitation_accepted_at),
      invitationError: request?.invitation_error || '',
      onboardingCompleted: Boolean(request?.onboarding_completed_at && membership?.organization_id),
    })
  }, [])

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      await hydrateUser(data.session?.user || null)
      if (mounted) setAuthLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (_event === 'PASSWORD_RECOVERY' && window.location.pathname !== '/accept-invitation') setRecoveryMode(true)
      setTimeout(async () => {
        if (!mounted) return
        await hydrateUser(session?.user || null)
        if (mounted) setAuthLoading(false)
      }, 0)
    })
    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [hydrateUser])

  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) return { success: false, error: 'Adresse e-mail ou mot de passe incorrect.' }
    await hydrateUser(data.user)
    return { success: true }
  }, [hydrateUser])

  const signup = useCallback(async ({ email, fullName, organizationName, phone }) => {
    const { error } = await supabase.functions.invoke('request-account', {
      body: {
        email: email.trim(),
        fullName: fullName.trim(),
        organizationName: organizationName.trim(),
        phone: phone.trim(),
      },
    })
    if (error) {
      let message = error.message
      try {
        const payload = await error.context?.json()
        if (payload?.error) message = payload.error
      } catch { /* The function may be unreachable and have no JSON response. */ }
      return { success: false, error: message }
    }
    return { success: true }
  }, [])

  const resetPassword = useCallback(async (email) => {
    if (!email?.trim()) return { success: false, error: 'Saisissez votre adresse e-mail.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` })
    return error ? { success: false, error: error.message } : { success: true }
  }, [])

  const logout = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
    window.history.replaceState({}, '', '/')
    setRecoveryMode(false)
  }, [])

  const refreshUser = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return { error: error || new Error('Session introuvable.') }
    await hydrateUser(data.user)
    return { error: null }
  }, [hydrateUser])

  return <AuthContext.Provider value={{ user, authLoading, recoveryMode, login, signup, resetPassword, refreshUser, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

const EMPTY_DATA = {
  fundingCases: [], fundingDocuments: [], rooms: [], calendarEvents: [], certifications: [], qualityItems: [], qualityActions: [], satisfactionResponses: [],
  communicationDrafts: [], admissionSteps: [], trainingCertificates: [], organizationSettings: [],
  invitations: [], contactInteractions: [], opportunityEvents: [], catalogRequests: [], assessmentAttempts: [], progressRecords: [],
  students: [], companies: [], opportunities: [], programs: [], trainers: [], sessions: [], invoices: [], payments: [],
  modules: [], lessons: [], enrollments: [], attendance: [], assessments: [], submissions: [], documents: [], notifications: [],
  alerts: [], audit: [], centers: [], steps: [], complianceDocuments: [], complianceAudit: [],
}

const clean = (record, ignored = []) => Object.fromEntries(
  Object.entries(record).filter(([key, value]) => !ignored.includes(key) && value !== undefined),
)
const identity = (row) => row

const SOURCES = {
  ...Object.fromEntries(Object.entries({ fundingCases: 'funding_cases', fundingDocuments: 'funding_documents', rooms: 'rooms', calendarEvents: 'calendar_events',
    certifications: 'certifications', qualityItems: 'quality_items', qualityActions: 'quality_actions', satisfactionResponses: 'satisfaction_responses',
    communicationDrafts: 'communication_drafts', admissionSteps: 'admission_steps', trainingCertificates: 'training_certificates', organizationSettings: 'organization_settings',
    invitations: 'organization_invitations', contactInteractions: 'contact_interactions', opportunityEvents: 'opportunity_events',
    catalogRequests: 'catalog_requests', assessmentAttempts: 'assessment_attempts', progressRecords: 'progress_records',
  }).map(([key, table]) => [key, { table, toDatabase: record => clean(record, ['id', 'created_at', 'updated_at', 'organization_id']), fromDatabase: identity }])),
  students: { table: 'contacts', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  companies: { table: 'companies', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  opportunities: {
    table: 'opportunities',
    toDatabase: (record) => ({
      ...clean(record, ['id', 'owner', 'next', 'created_at', 'updated_at']),
      ...(record.owner !== undefined ? { owner_name: record.owner } : {}),
      ...(record.next !== undefined ? { next_action: record.next || null } : {}),
    }),
    fromDatabase: (row) => ({ ...row, owner: row.owner_name, next: row.next_action }),
  },
  programs: { table: 'programs', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  trainers: { table: 'trainers', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  sessions: {
    table: 'sessions',
    toDatabase: (record) => ({
      ...clean(record, ['id', 'start', 'end', 'created_at', 'updated_at']),
      ...(record.start !== undefined ? { start_date: record.start || null } : {}),
      ...(record.end !== undefined ? { end_date: record.end || null } : {}),
    }),
    fromDatabase: (row) => ({ ...row, start: row.start_date, end: row.end_date }),
  },
  invoices: {
    table: 'invoices',
    toDatabase: (record) => ({
      ...clean(record, ['id', 'due', 'created_at', 'updated_at']),
      ...(record.due !== undefined ? { due_date: record.due || null } : {}),
    }),
    fromDatabase: (row) => ({ ...row, due: row.due_date }),
  },
  payments: { table: 'payments', toDatabase: (record) => clean(record, ['id', 'created_at']), fromDatabase: identity },
  modules: { table: 'course_modules', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  lessons: { table: 'lessons', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  enrollments: { table: 'enrollments', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  attendance: { table: 'attendance_records', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  assessments: { table: 'assessments', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  submissions: { table: 'assessment_submissions', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  documents: { table: 'documents', toDatabase: (record) => clean(record, ['id', 'created_at', 'updated_at']), fromDatabase: identity },
  notifications: { table: 'notifications', toDatabase: (record) => clean(record, ['id', 'created_at']), fromDatabase: identity },
  alerts: {
    table: 'alerts',
    toDatabase: (record) => ({
      ...clean(record, ['id', 'centerId', 'dueDate', 'created_at', 'updated_at']),
      ...(record.centerId !== undefined ? { center_id: record.centerId || null } : {}),
      ...(record.dueDate !== undefined ? { due_date: record.dueDate || null } : {}),
    }),
    fromDatabase: (row) => ({ ...row, centerId: row.center_id, dueDate: row.due_date }),
  },
  audit: {
    table: 'audit_entries',
    toDatabase: (record) => ({ ...clean(record, ['id', 'at', 'created_at']), ...(record.at !== undefined ? { occurred_at: record.at } : {}) }),
    fromDatabase: (row) => ({ ...row, at: row.occurred_at }),
  },
  centers: {
    table: 'client_centers',
    toDatabase: (record) => ({
      name: record.name, legal_name: record.legalName, legal_form: record.legalForm, siret: record.siret, city: record.city,
      contact_name: record.contactName, contact_email: record.contactEmail, phone: record.phone, assigned_to: record.assignedTo,
      nda: record.nda, uai: record.uai,
    }),
    fromDatabase: (row) => ({
      ...row, legalName: row.legal_name, legalForm: row.legal_form, contactName: row.contact_name,
      contactEmail: row.contact_email, assignedTo: row.assigned_to, createdAt: row.created_at,
    }),
  },
  steps: {
    table: 'compliance_steps',
    toDatabase: (record) => ({
      center_id: record.centerId, step_key: record.key, status: record.status, deadline: record.deadline || null,
      notes: record.notes || '', tasks: record.tasks || [],
    }),
    fromDatabase: (row) => ({ ...row, centerId: row.center_id, key: row.step_key }),
  },
  complianceDocuments: {
    table: 'compliance_documents',
    toDatabase: (record) => ({
      center_id: record.centerId, step_key: record.key, name: record.name, storage_path: record.storagePath,
      status: record.status || 'À vérifier', added_by: record.addedBy,
    }),
    fromDatabase: (row) => ({ ...row, centerId: row.center_id, key: row.step_key, storagePath: row.storage_path, addedAt: row.created_at }),
  },
  complianceAudit: {
    table: 'compliance_audit',
    toDatabase: (record) => ({ center_id: record.centerId, action: record.action, actor_id: record.actorId, actor_name: record.actor }),
    fromDatabase: (row) => ({ ...row, centerId: row.center_id, actor: row.actor_name, at: row.created_at }),
  },
}

export function AppProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState(EMPTY_DATA)
  const [dataLoading, setDataLoading] = useState(true)
  const [dataError, setDataError] = useState('')
  const [selectedCenterId, setSelectedCenterId] = useState(() => localStorage.getItem('fp_selected_center') || '')

  const loadData = useCallback(async () => {
    if (!user?.organizationId) {
      setData(EMPTY_DATA)
      setDataLoading(false)
      return
    }
    setDataLoading(true)
    setDataError('')
    const results = await Promise.all(Object.entries(SOURCES).map(async ([collection, source]) => {
      const { data: rows, error } = await supabase.from(source.table).select('*').eq('organization_id', user.organizationId).order('created_at', { ascending: false })
      return { collection, source, rows: rows || [], error }
    }))
    const next = { ...EMPTY_DATA }
    const failures = []
    results.forEach(({ collection, source, rows, error }) => {
      if (error) failures.push(source.table)
      else next[collection] = rows.map(source.fromDatabase)
    })
    setData(next)
    if (failures.length) setDataError(`Migration requise pour : ${failures.join(', ')}.`)
    setDataLoading(false)
  }, [user])

  useEffect(() => {
    loadData().catch((error) => {
      console.error(error)
      setDataError('Impossible de charger les données de l’organisme.')
      setDataLoading(false)
    })
  }, [loadData])

  const addRecord = useCallback(async (collection, record) => {
    const source = SOURCES[collection]
    if (!source || !user?.organizationId) return { data: null, error: new Error('Collection indisponible.') }
    const payload = { ...source.toDatabase(record), organization_id: user.organizationId }
    const { data: inserted, error } = await supabase.from(source.table).insert(payload).select().single()
    if (error) {
      setDataError(error.message)
      return { data: null, error }
    }
    const created = source.fromDatabase(inserted)
    setData((current) => ({ ...current, [collection]: [created, ...current[collection]] }))
    return { data: created, error: null }
  }, [user])

  const updateRecord = useCallback(async (collection, id, updates) => {
    const source = SOURCES[collection]
    if (!source || !user?.organizationId) return { error: new Error('Collection indisponible.') }
    const { data: updated, error } = await supabase.from(source.table).update(source.toDatabase(updates)).eq('id', id).eq('organization_id', user.organizationId).select().single()
    if (error) {
      setDataError(error.message)
      return { error }
    }
    const normalized = source.fromDatabase(updated)
    setData((current) => ({ ...current, [collection]: current[collection].map((item) => item.id === id ? normalized : item) }))
    return { data: normalized, error: null }
  }, [user])

  const deleteRecord = useCallback(async (collection, id) => {
    const source = SOURCES[collection]
    if (!source || !user?.organizationId) return { error: new Error('Collection indisponible.') }
    const { error } = await supabase.from(source.table).delete().eq('id', id).eq('organization_id', user.organizationId)
    if (error) {
      setDataError(error.message)
      return { error }
    }
    setData((current) => ({ ...current, [collection]: current[collection].filter((item) => item.id !== id) }))
    return { error: null }
  }, [user])

  const logActivity = useCallback(async (centerId, action) => {
    if (centerId) return addRecord('complianceAudit', { centerId, action, actorId: user?.id, actor: user?.name })
    return addRecord('audit', { action, actor: user?.name, at: new Date().toISOString() })
  }, [addRecord, user?.id, user?.name])

  const addCenter = useCallback(async (center) => {
    const result = await addRecord('centers', { ...center, nda: '', uai: '' })
    if (result.error || !result.data) return null
    const inserted = await Promise.all(buildSteps(result.data.id, 0).map((step) => addRecord('steps', step)))
    if (inserted.some((entry) => entry.error)) setDataError('Le centre est créé, mais certaines étapes n’ont pas pu être ajoutées.')
    setSelectedCenterId(result.data.id)
    localStorage.setItem('fp_selected_center', result.data.id)
    await logActivity(result.data.id, 'Nouveau centre créé')
    return result.data
  }, [addRecord, logActivity])

  const updateCenter = useCallback((id, updates) => updateRecord('centers', id, updates), [updateRecord])
  const updateStep = useCallback((centerId, key, updates) => {
    const step = data.steps.find((item) => item.centerId === centerId && item.key === key)
    return step ? updateRecord('steps', step.id, { ...step, ...updates }) : Promise.resolve({ error: new Error('Étape introuvable.') })
  }, [data.steps, updateRecord])

  const toggleTask = useCallback(async (centerId, key, taskId) => {
    const step = data.steps.find((item) => item.centerId === centerId && item.key === key)
    if (!step) return
    const tasks = step.tasks.map((task) => task.id === taskId ? { ...task, done: !task.done } : task)
    const done = tasks.filter((task) => task.done).length
    await updateRecord('steps', step.id, { ...step, tasks, status: done === tasks.length ? 'Terminé' : done ? 'En cours' : 'À démarrer' })
    await logActivity(centerId, `Checklist ${STEP_BY_KEY[key].shortTitle} mise à jour`)
  }, [data.steps, logActivity, updateRecord])

  const addDocument = useCallback(async (centerId, key, file) => {
    if (!user?.organizationId) return { error: new Error('Organisation introuvable.') }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '-')
    const path = `${user.organizationId}/compliance/${centerId}/${crypto.randomUUID()}-${safeName}`
    const { error: uploadError } = await supabase.storage.from('training-documents').upload(path, file, { upsert: false })
    if (uploadError) {
      setDataError(uploadError.message)
      return { error: uploadError }
    }
    const result = await addRecord('complianceDocuments', { centerId, key, name: file.name, storagePath: path, status: 'À vérifier', addedBy: user.id })
    if (!result.error) await logActivity(centerId, `Document ajouté : ${file.name}`)
    return result
  }, [addRecord, logActivity, user])

  const updateDocument = useCallback((_centerId, _key, documentId, updates) => updateRecord('complianceDocuments', documentId, updates), [updateRecord])
  const resolveAlert = useCallback((id) => updateRecord('alerts', id, { resolved: true }), [updateRecord])
  const selectCenter = useCallback((id) => {
    setSelectedCenterId(id)
    localStorage.setItem('fp_selected_center', id)
  }, [])

  const hydratedSteps = useMemo(() => data.steps.map((step) => ({
    ...step,
    documents: data.complianceDocuments.filter((document) => document.centerId === step.centerId && document.key === step.key),
  })), [data.complianceDocuments, data.steps])
  const selectedCenter = data.centers.find((center) => center.id === selectedCenterId) || data.centers[0] || null
  const selectedSteps = hydratedSteps.filter((step) => step.centerId === selectedCenter?.id)
  const centerProgress = useCallback((centerId) => {
    const tasks = hydratedSteps.filter((step) => step.centerId === centerId).flatMap((step) => step.tasks || [])
    return tasks.length ? Math.round((tasks.filter((task) => task.done).length / tasks.length) * 100) : 0
  }, [hydratedSteps])

  const stats = useMemo(() => {
    const paidByInvoice = data.payments.reduce((acc, payment) => ({ ...acc, [payment.invoice_id]: (acc[payment.invoice_id] || 0) + Number(payment.amount || 0) }), {})
    const attendancePresent = data.attendance.filter((record) => record.status === 'Présent' || record.status === 'Retard').length
    const completionValues = data.enrollments.map((enrollment) => Number(enrollment.progress || 0))
    const progressValues = data.centers.map((center) => centerProgress(center.id))
    return {
      totalStudents: data.students.filter((student) => !student.archived_at).length,
      activeStudents: data.students.filter((student) => !student.archived_at && ['Actif', 'Inscrit', 'En formation'].includes(student.enrollment_status || student.status)).length,
      trainers: data.trainers.filter((trainer) => trainer.status !== 'Archivé').length,
      companies: data.companies.filter((company) => !company.archived_at).length,
      sessions: data.sessions.length,
      upcomingSessions: data.sessions.filter((session) => session.start && session.start >= TODAY_ISO).length,
      attendanceRate: data.attendance.length ? Math.round((attendancePresent / data.attendance.length) * 100) : 0,
      completionRate: completionValues.length ? Math.round(completionValues.reduce((sum, value) => sum + value, 0) / completionValues.length) : 0,
      overdueAmount: data.invoices.filter((invoice) => invoice.status === 'En retard').reduce((sum, invoice) => sum + Math.max(0, Number(invoice.amount || 0) - (paidByInvoice[invoice.id] || 0)), 0),
      pendingAmount: data.invoices.filter((invoice) => !['Payée', 'Annulée'].includes(invoice.status)).reduce((sum, invoice) => sum + Math.max(0, Number(invoice.amount || 0) - (paidByInvoice[invoice.id] || 0)), 0),
      missingDocuments: data.documents.filter((document) => ['Manquant', 'À fournir'].includes(document.status)).length,
      unreadNotifications: data.notifications.filter((notification) => !notification.read_at).length,
      centers: data.centers.length,
      activeDossiers: hydratedSteps.filter((step) => step.status === 'En cours').length,
      deadlines: hydratedSteps.filter((step) => step.deadline && step.status !== 'Terminé').length,
      alerts: data.alerts.filter((alert) => !alert.resolved).length,
      averageProgress: progressValues.length ? Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length) : 0,
    }
  }, [centerProgress, data, hydratedSteps])

  return (
    <AppContext.Provider value={{
      ...data, steps: hydratedSteps, stats, dataLoading, dataError, reloadData: loadData, addRecord, updateRecord, deleteRecord,
      selectedCenter, selectedCenterId: selectedCenter?.id || '', selectedSteps, selectCenter, centerProgress,
      addCenter, updateCenter, updateStep, toggleTask, addDocument, updateDocument, resolveAlert, logActivity,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
