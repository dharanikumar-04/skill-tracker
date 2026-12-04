import { Link } from 'react-router-dom'
import { Panel } from '@/components/ui/Panel'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#111318] p-6 flex items-center justify-center">
      <div className="w-full max-w-md">
        <Panel
          title="Page not found"
          description="The requested route does not exist in Skill Tracker for Squaddies."
        >
          <Link
            to="/login"
            className="inline-flex min-h-[40px] items-center justify-center rounded-[10px] bg-[#D65A48] px-4 py-2 text-sm font-medium text-[#111318] hover:bg-[#DF6B5A] transition-colors"
          >
            Return to sign in
          </Link>
        </Panel>
      </div>
    </div>
  )
}
