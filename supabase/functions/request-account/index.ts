import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/http.ts'

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405)

  try {
    const body = await request.json()
    const email = String(body.email || '').trim().toLowerCase()
    const fullName = String(body.fullName || '').trim()
    const organizationName = String(body.organizationName || '').trim()
    const phone = String(body.phone || '').trim()

    if (!emailPattern.test(email)) return json({ error: 'L’adresse e-mail est invalide.' }, 400)
    if (fullName.length < 2 || fullName.length > 150) return json({ error: 'Le nom complet est obligatoire.' }, 400)
    if (organizationName.length < 2 || organizationName.length > 200) return json({ error: 'Le nom de l’entreprise est obligatoire.' }, 400)
    if (phone.length > 40) return json({ error: 'Le numéro de téléphone est invalide.' }, 400)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
    const serviceRoleKey = secretKeys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) return json({ error: 'Service temporairement indisponible.' }, 503)

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { data, error } = await admin.from('account_requests').insert({
      email,
      full_name: fullName,
      organization_name: organizationName,
      phone: phone || null,
      status: 'pending',
    }).select('id').single()

    if (error?.code === '23505') {
      return json({ error: 'Une demande existe déjà pour cette adresse e-mail.' }, 409)
    }
    if (error) {
      console.error('request-account insert failed', error.code, error.message)
      return json({ error: 'Impossible d’enregistrer la demande pour le moment.' }, 500)
    }
    return json({ requestId: data.id }, 201)
  } catch (error) {
    console.error('request-account failed', error)
    return json({ error: 'Requête invalide.' }, 400)
  }
})

