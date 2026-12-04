// Supabase Edge Function: username-login
// Resolves normalized username -> internal auth identity server-side without exposing account existence.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const body = (await req.json()) as { username?: unknown; password?: unknown }
    const rawUsername = typeof body.username === 'string' ? body.username : ''
    const password = typeof body.password === 'string' ? body.password : ''

    const username = normalizeUsername(rawUsername)
    if (username.length < 3 || username.length > 40 || password.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid username or password.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

    const admin = createClient(supabaseUrl, serviceRoleKey)
    const { data: profileRow } = await admin
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle()

    if (!profileRow) {
      return new Response(JSON.stringify({ error: 'Invalid username or password.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { data: identityRow } = await admin
      .from('auth_identity_map')
      .select('internal_email')
      .eq('user_id', profileRow.id)
      .maybeSingle()

    if (!identityRow) {
      return new Response(JSON.stringify({ error: 'Invalid username or password.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const authClient = createClient(supabaseUrl, anonKey)
    const { data: signInData, error: signInError } = await authClient.auth.signInWithPassword({
      email: identityRow.internal_email,
      password,
    })

    if (signInError || !signInData.session) {
      return new Response(JSON.stringify({ error: 'Invalid username or password.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    await admin.from('audit_logs').insert({
      actor_id: profileRow.id,
      action: 'user_login',
      entity_type: 'profile',
      entity_id: profileRow.id,
      metadata: { method: 'username_password' },
    })

    return new Response(
      JSON.stringify({
        session: {
          access_token: signInData.session.access_token,
          refresh_token: signInData.session.refresh_token,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  } catch {
    return new Response(JSON.stringify({ error: 'Authentication request could not be processed.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
