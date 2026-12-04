import { describe, expect, it } from 'vitest'
import { validateEvidenceFile } from './useSubmissions'

describe('validateEvidenceFile', () => {
  it('accepts allowed MIME types within size limit', () => {
    const file = new File(['hello'], 'capture.txt', { type: 'text/plain' })
    expect(validateEvidenceFile(file)).toBeNull()
  })

  it('rejects unsupported executable MIME types', () => {
    const file = new File(['MZ'], 'payload.exe', { type: 'application/x-msdownload' })
    expect(validateEvidenceFile(file)).toMatch(/Unsupported file type/)
  })
})
