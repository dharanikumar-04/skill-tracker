import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { useAuth } from './useAuth'
import { changePasswordSchema, type ChangePasswordFormValues } from './validation'
import { getPortalHome } from './portalRouting'
import { Button } from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/Input'
import { ErrorState } from '@/components/ui/States'

export function ChangePasswordPage() {
  const { profile, updatePassword, signOut } = useAuth()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  })

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setSubmitError(null)
    try {
      await updatePassword(values.newPassword)
      if (profile) {
        navigate(getPortalHome(profile.role), { replace: true })
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to update password.')
    }
  }

  return (
    <div className="min-h-screen bg-[#111318] px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-[440px] rounded-[12px] border border-[#303640] bg-[#1B2028] p-6 space-y-5">
        <div className="space-y-1">
          <h1 className="text-lg font-medium text-[#EDEFF2]">Rotate your initial password</h1>
          <p className="text-sm text-[#A7B0BE]">
            Set a strong private password before entering your portal.
          </p>
        </div>

        {submitError && <ErrorState title="Password update failed" message={submitError} />}

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.newPassword)}
              {...register('newPassword')}
            />
            {errors.newPassword && (
              <p className="text-xs text-[#F1999D]" role="alert">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-[#F1999D]" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => void signOut()}>
              Sign out
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              <KeyRound className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Save new password</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
