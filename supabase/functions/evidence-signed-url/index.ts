// Supabase Edge Function: evidence-signed-url
// Verifies JWT + ownership or assigned professor relationship before issuing a short-lived signed URL.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = (await req.json()) as { evidenceFileId?: unknown }
    const evidenceFileId = typeof body.evidenceFileId === 'string' ? body.evidenceFileId : ''
    if (!evidenceFileId) {
      return new Response(JSON.stringify({ error: 'evidenceFileId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: userData, error: userError } = await userClient.auth.getUser()
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // RLS on evidence_files enforces student ownership or assigned professor access
    const { data: evidence, error: evidenceError } = await userClient
      .from('evidence_files')
      .select('id, storage_path, file_name')
      .eq('id', evidenceFileId)
      .single()

    if (evidenceError || !evidence) {
      return new Response(JSON.stringify({ error: 'Evidence file not found or access denied' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const admin = createClient(supabaseUrl, serviceRoleKey)
    const { data: signed, error: signError } = await admin.storage
      .from('evidence')
      .createSignedUrl(evidence.storage_path, 60)

    if (signError || !signed?.signedUrl) {
      return new Response(JSON.stringify({ error: 'Unable to generate signed URL' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    await admin.from('audit_logs').insert({
      actor_id: userData.user.id,
      action: 'evidence_accessed',
      entity_type: 'evidence_file',
      entity_id: evidence.id,
      metadata: { file_name: evidence.file_name },
    })

    return new Response(JSON.stringify({ signedUrl: signed.signedUrl }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
