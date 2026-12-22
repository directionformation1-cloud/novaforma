import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/http.ts'

type InvitationAction = 'approve' | 'resend'

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const publishableKeys = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}')
  const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
  const anonKey = publishableKeys.default || Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = secretKeys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const portalUrl = Deno.env.get('NOVA_PORTAL_URL')?.replace(/\/$/, '')
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !portalUrl) {
    return json({ error: 'La fonction d’invitation n’est pas configurée.' }, 503)
  }

  const authorization = request.headers.get('Authorization') || ''
  const token = authorization.replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'Authentification requise.' }, 401)

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const mailClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData.user) return json({ error: 'Session administrateur invalide.' }, 401)
  const actorId = userData.user.id

  const { data: isPlatformAdmin, error: permissionError } = await caller.rpc('current_user_is_platform_admin')
  if (permissionError || !isPlatformAdmin) return json({ error: 'Accès réservé aux administrateurs de plateforme.' }, 403)

  let requestId = ''
  let action: InvitationAction = 'approve'
  try {
    const body = await request.json()
    requestId = String(body.requestId || '')
    action = body.action === 'resend' ? 'resend' : 'approve'
  } catch {
    return json({ error: 'Requête invalide.' }, 400)
  }

  const { data: accountRequest, error: requestError } = await admin.from('account_requests')
    .select('*').eq('id', requestId).maybeSingle()
  if (requestError || !accountRequest) return json({ error: 'Demande de compte introuvable.' }, 404)

  if (action === 'resend') {
    if (!['approved', 'invited'].includes(accountRequest.status)) {
      return json({ error: 'Cette invitation ne peut pas être renvoyée.' }, 409)
    }
    const lastSent = accountRequest.invitation_last_sent_at
      ? new Date(accountRequest.invitation_last_sent_at).getTime()
      : 0
    if (lastSent && Date.now() - lastSent < 60_000) {
      return json({ error: 'Patientez une minute avant de renvoyer l’invitation.' }, 429)
    }
  } else {
    if (!['pending', 'rejected'].includes(accountRequest.status)) {
      return json({ error: 'Cette demande a déjà été traitée.' }, 409)
    }
    const { error: approvalError } = await caller.rpc('approve_account_request', {
      p_request_id: requestId,
    })
    if (approvalError) return json({ error: approvalError.message }, 403)
  }

  const redirectTo = `${portalUrl}/accept-invitation`
  let authUserId: string | null = accountRequest.auth_user_id
  let existingAccount = Boolean(authUserId)

  try {
    if (!authUserId) {
      const { data: existingId, error: lookupError } = await admin.rpc('find_auth_user_id_by_email', {
        p_email: accountRequest.email,
      })
      if (lookupError) throw lookupError
      authUserId = existingId
      existingAccount = Boolean(existingId)
    }

    if (!authUserId) {
      const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
        accountRequest.email,
        {
          redirectTo,
          data: {
            full_name: accountRequest.full_name,
            organization_name: accountRequest.organization_name,
            phone: accountRequest.phone,
            account_request_id: accountRequest.id,
          },
        },
      )
      if (inviteError || !invited.user) throw inviteError || new Error('Le compte invité n’a pas été créé.')
      authUserId = invited.user.id
    } else {
      // Supabase does not allow inviteUserByEmail for an existing identity.
      // A recovery link creates the same verified session on the acceptance page,
      // where the client chooses a fresh password before onboarding.
      const { error: recoveryError } = await mailClient.auth.resetPasswordForEmail(
        accountRequest.email,
        { redirectTo },
      )
      if (recoveryError) throw recoveryError
    }

    const { error: recordError } = await admin.rpc('record_account_invitation', {
      p_request_id: requestId,
      p_auth_user_id: authUserId,
      p_actor_id: actorId,
      p_is_resend: action === 'resend',
    })
    if (recordError) throw recordError
    return json({ status: 'invited', existingAccount })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'L’envoi de l’invitation a échoué.'
    console.error('account invitation failed', requestId, message)
    await admin.rpc('record_account_invitation_error', {
      p_request_id: requestId,
      p_actor_id: actorId,
      p_error: message,
    })
    return json({ error: `Invitation non envoyée : ${message}` }, 502)
  }
})

