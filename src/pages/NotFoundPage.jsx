
import { ArrowLeft, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <SearchX size={40} className="text-[#81936d]" strokeWidth={1.5} />

      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#879476]">
        Error 404
      </p>

      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        Page not found
      </h1>

      <p className="mt-3 max-w-sm text-sm leading-6 text-[#85867d]">
        This page doesn’t exist or may have been moved. Let’s get you back to your workspace.
      </p>

      <Link
        to="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#30392b] px-4 py-2.5 text-xs font-semibold text-white"
      >
        <ArrowLeft size={15} />
        Return to dashboard
      </Link>
    </section>
  )
}
