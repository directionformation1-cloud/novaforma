import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
})

export async function POST(request) {
  try {
    if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PRICE_ID) {
      return json({ error: 'Le paiement Stripe doit encore être activé par l’administrateur.' }, 503)
    }

    const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
    if (!token) return json({ error: 'Connexion requise.' }, 401)

    const body = await request.json()
    if (!body.organizationId) return json({ error: 'Organisme manquant.' }, 400)

    const supabase = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      { global: { headers: { Authorization: `Bearer ${token}` } } },
    )
    const { data: authData, error: authError } = await supabase.auth.getUser(token)
    if (authError || !authData.user) return json({ error: 'Session expirée.' }, 401)

    const { data: membership } = await supabase
      .from('organization_members')
      .select('organization_id, role')
      .eq('organization_id', body.organizationId)
      .eq('user_id', authData.user.id)
      .in('role', ['owner', 'administrator'])
      .maybeSingle()
    if (!membership) return json({ error: 'Accès administrateur requis.' }, 403)

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
    const siteUrl = process.env.SITE_URL || new URL(request.url).origin
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: authData.user.email,
      client_reference_id: body.organizationId,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      allow_promotion_codes: true,
      billing_address_collection: 'required',
      success_url: `${siteUrl}/admin?payment=success`,
      cancel_url: `${siteUrl}/admin?payment=cancelled`,
      metadata: { organization_id: body.organizationId, user_id: authData.user.id },
      subscription_data: { metadata: { organization_id: body.organizationId } },
    })

    return json({ url: session.url })
  } catch (error) {
    console.error('Stripe checkout error', error)
    return json({ error: 'Impossible d’ouvrir le paiement pour le moment.' }, 500)
  }
}
