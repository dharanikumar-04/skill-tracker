import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldCheck, Lock } from 'lucide-react'
import { useAuth } from './useAuth'
import { loginSchema, type LoginFormValues } from './validation'
import { Button } from '@/components/ui/Button'
import { Input, Label } from '@/components/ui/Input'
import { ErrorState } from '@/components/ui/States'

export function LoginPage() {
  const { signInWithUsername, isConfigured, authError } = useAuth()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null)
    try {
      await signInWithUsername(values.username, values.password)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to sign in.')
    }
  }

  return (
    <div className="min-h-screen bg-[#111318] px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-[420px] space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#303640] bg-[#1B2028] text-[#D65A48]">
            <ShieldCheck className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-medium text-[#EDEFF2]">Skill Tracker for Squaddies</h1>
            <p className="text-sm text-[#A7B0BE]">12-week ethical hacking mentorship</p>
          </div>
        </div>

        <div className="rounded-[12px] border border-[#303640] bg-[#1B2028] p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-medium text-[#EDEFF2]">Sign in to your portal</h2>
            <p className="text-sm text-[#A7B0BE]">
              Enter your assigned username and password.
            </p>
          </div>

          {!isConfigured && (
            <ErrorState
              title="Supabase configuration required"
              message="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment before signing in."
            />
          )}

          {(submitError || authError) && (
            <ErrorState title="Sign-in failed" message={submitError ?? authError ?? ''} />
          )}

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                placeholder="dharanikumar"
                aria-invalid={Boolean(errors.username)}
                {...register('username')}
              />
              {errors.username && (
                <p className="text-xs text-[#F1999D]" role="alert">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
              {errors.password && (
                <p className="text-xs text-[#F1999D]" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
              disabled={!isConfigured}
            >
              <Lock className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Sign in</span>
            </Button>
          </form>
        </div>

        <p className="text-xs text-[#76808F]">
          Authorized training workspace for Dharanikumar and Professor George Gabriel Richard Roy.
        </p>
      </div>
    </div>
  )
}
