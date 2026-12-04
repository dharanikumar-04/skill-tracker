/**
 * Out-of-band initial user provisioning script for Skill Tracker for Squaddies.
 * Reads all credentials from environment variables. Never hardcode passwords.
 *
 * Required env vars:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * - STUDENT_INITIAL_PASSWORD
 * - PROFESSOR_INITIAL_PASSWORD
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const studentPassword = process.env.STUDENT_INITIAL_PASSWORD
const professorPassword = process.env.PROFESSOR_INITIAL_PASSWORD

if (!supabaseUrl || !serviceRoleKey || !studentPassword || !professorPassword) {
  console.error(
    'Missing required env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STUDENT_INITIAL_PASSWORD, PROFESSOR_INITIAL_PASSWORD',
  )
  process.exit(1)
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function ensureUser({
  username,
  fullName,
  role,
  password,
}) {
  const internalEmail = `${username}@squaddies.internal`

  const { data: existingProfile } = await admin
    .from('profiles')
    .select('id')
    .eq('username', username)
    .maybeSingle()

  if (existingProfile) {
    console.log(`User ${username} already provisioned (${existingProfile.id})`)
    return existingProfile.id
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: internalEmail,
    password,
    email_confirm: true,
    user_metadata: { username, full_name: fullName, role },
  })

  if (createError || !created.user) {
    throw new Error(`Failed creating auth user ${username}: ${createError?.message}`)
  }

  const userId = created.user.id

  const { error: profileError } = await admin.from('profiles').insert({
    id: userId,
    username,
    full_name: fullName,
    role,
    must_change_password: true,
  })
  if (profileError) throw profileError

  const { error: mapError } = await admin.from('auth_identity_map').insert({
    user_id: userId,
    internal_email: internalEmail,
  })
  if (mapError) throw mapError

  console.log(`Provisioned ${role} "${fullName}" (@${username}) -> ${userId}`)
  return userId
}

async function main() {
  const studentId = await ensureUser({
    username: 'dharanikumar',
    fullName: 'Dharanikumar',
    role: 'student',
    password: studentPassword,
  })

  const professorId = await ensureUser({
    username: 'george.roy',
    fullName: 'George Gabriel Richard Roy',
    role: 'professor',
    password: professorPassword,
  })

  const { error: assignError } = await admin
    .from('mentor_assignments')
    .upsert(
      { student_id: studentId, professor_id: professorId },
      { onConflict: 'student_id,professor_id' },
    )

  if (assignError) throw assignError

  console.log('Verified mentor assignment: Dharanikumar -> Professor George Gabriel Richard Roy')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
