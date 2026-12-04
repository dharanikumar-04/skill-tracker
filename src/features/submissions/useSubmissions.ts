import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { ReviewDecision, SubmissionStatus } from '@/types/domain'

export interface EvidenceFileRecord {
  id: string
  submission_version_id: string
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  created_at: string
}

export interface SubmissionVersionRecord {
  id: string
  submission_id: string
  version_number: number
  explanation: string
  created_at: string
  evidence_files: EvidenceFileRecord[]
}

export interface ReviewRecord {
  id: string
  submission_id: string
  submission_version_id: string
  professor_id: string
  decision: ReviewDecision
  feedback: string
  created_at: string
}

export interface SubmissionRecord {
  id: string
  student_id: string
  task_id: string | null
  lab_id: string | null
  title: string
  status: SubmissionStatus
  current_version: number
  submitted_at: string | null
  created_at: string
  updated_at: string
  submission_versions: SubmissionVersionRecord[]
  reviews: ReviewRecord[]
}

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/json',
])

const MAX_EVIDENCE_BYTES = 25 * 1024 * 1024

export function validateEvidenceFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return `Unsupported file type "${file.type || 'unknown'}". Allowed: PNG, JPEG, WEBP, PDF, TXT, MD, JSON.`
  }
  if (file.size <= 0 || file.size > MAX_EVIDENCE_BYTES) {
    return 'File size must be between 1 byte and 25 MB.'
  }
  return null
}

export function useStudentSubmissions(studentId: string | undefined) {
  return useQuery({
    queryKey: ['submissions', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<SubmissionRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('submissions')
        .select(
          `
          id, student_id, task_id, lab_id, title, status, current_version, submitted_at, created_at, updated_at,
          submission_versions (
            id, submission_id, version_number, explanation, created_at,
            evidence_files ( id, submission_version_id, storage_path, file_name, mime_type, size_bytes, created_at )
          ),
          reviews ( id, submission_id, submission_version_id, professor_id, decision, feedback, created_at )
        `,
        )
        .eq('student_id', studentId!)
        .order('updated_at', { ascending: false })

      if (error) throw new Error(error.message)
      return (data ?? []) as SubmissionRecord[]
    },
  })
}

export function useCreateDraftSubmission(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      title: string
      taskId: string | null
      labId: string | null
      explanation: string
      files: File[]
    }) => {
      if (!studentId) throw new Error('Authenticated student is required.')
      for (const file of input.files) {
        const fileErr = validateEvidenceFile(file)
        if (fileErr) throw new Error(fileErr)
      }

      const supabase = getSupabaseClient()
      const { data: sub, error: subErr } = await supabase
        .from('submissions')
        .insert({
          student_id: studentId,
          task_id: input.taskId,
          lab_id: input.labId,
          title: input.title.trim(),
          status: 'draft',
          current_version: 1,
        })
        .select()
        .single<{ id: string }>()

      if (subErr || !sub) throw new Error(subErr?.message || 'Unable to create submission draft.')

      const { data: ver, error: verErr } = await supabase
        .from('submission_versions')
        .insert({
          submission_id: sub.id,
          version_number: 1,
          explanation: input.explanation.trim(),
        })
        .select()
        .single<{ id: string }>()

      if (verErr || !ver) throw new Error(verErr?.message || 'Unable to save submission version.')

      for (const file of input.files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const storagePath = `${studentId}/${sub.id}/v1/${crypto.randomUUID()}-${safeName}`

        const { error: uploadErr } = await supabase.storage
          .from('evidence')
          .upload(storagePath, file, { contentType: file.type, upsert: false })

        if (uploadErr) throw new Error(uploadErr.message)

        const { error: metaErr } = await supabase.from('evidence_files').insert({
          submission_version_id: ver.id,
          storage_path: storagePath,
          file_name: file.name,
          mime_type: file.type,
          size_bytes: file.size,
        })

        if (metaErr) throw new Error(metaErr.message)
      }

      return sub
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['submissions', studentId] })
    },
  })
}

export function useSubmitOrResubmit(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      submissionId: string
      nextVersionNumber: number
      explanation: string
      files: File[]
      isResubmission: boolean
    }) => {
      if (!studentId) throw new Error('Authenticated student is required.')
      for (const file of input.files) {
        const fileErr = validateEvidenceFile(file)
        if (fileErr) throw new Error(fileErr)
      }

      const supabase = getSupabaseClient()
      const { data: updated, error: rpcErr } = await supabase.rpc('submit_submission_version', {
        p_submission_id: input.submissionId,
        p_explanation: input.explanation.trim(),
      })

      if (rpcErr) throw new Error(rpcErr.message)

      if (input.files.length > 0) {
        const { data: ver, error: verLookupErr } = await supabase
          .from('submission_versions')
          .select('id')
          .eq('submission_id', input.submissionId)
          .eq('version_number', input.isResubmission ? input.nextVersionNumber : 1)
          .single<{ id: string }>()

        if (verLookupErr || !ver) {
          throw new Error('Submission saved, but evidence version lookup failed.')
        }

        for (const file of input.files) {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
          const versionTag = input.isResubmission ? input.nextVersionNumber : 1
          const storagePath = `${studentId}/${input.submissionId}/v${versionTag}/${crypto.randomUUID()}-${safeName}`

          const { error: uploadErr } = await supabase.storage
            .from('evidence')
            .upload(storagePath, file, { contentType: file.type, upsert: false })

          if (uploadErr) throw new Error(uploadErr.message)

          const { error: metaErr } = await supabase.from('evidence_files').insert({
            submission_version_id: ver.id,
            storage_path: storagePath,
            file_name: file.name,
            mime_type: file.type,
            size_bytes: file.size,
          })

          if (metaErr) throw new Error(metaErr.message)
        }
      }

      return updated
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['submissions', studentId] })
    },
  })
}

export async function fetchEvidenceSignedUrl(evidenceFileId: string): Promise<string> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.functions.invoke<{ signedUrl?: string; error?: string }>(
    'evidence-signed-url',
    { body: { evidenceFileId } },
  )
  if (error || !data?.signedUrl) {
    throw new Error(data?.error || 'Unable to generate authorized evidence link.')
  }
  return data.signedUrl
}
