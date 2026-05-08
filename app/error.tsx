"use client"

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function Error({ error, reset }: ErrorProps) {
  return (
    <main className="p-6 flex flex-col items-center gap-4 pt-24 text-slate-400">
      <p className="text-lg">Failed to load cards</p>
      <p className="text-sm text-slate-500">{error.message}</p>
      <button
        onClick={reset}
        className="text-sm px-4 py-2 rounded-md border border-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
      >
        Try again
      </button>
    </main>
  )
}
