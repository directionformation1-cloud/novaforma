import { supabase } from './supabaseClient'

export async function openSubscriptionCheckout(organizationId) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Reconnectez-vous avant de choisir une offre.')

  const response = await fetch('/api/create-checkout-session', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ organizationId }),
  })

  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'Le paiement est momentanément indisponible.')
  window.location.assign(payload.url)
}
