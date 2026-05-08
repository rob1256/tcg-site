export default function LoadingSpinner() {
  return (
    <div className="flex justify-center py-8">
      <div
        className="w-7 h-7 rounded-full border-2 border-slate-700 border-t-slate-400 animate-spin"
        role="status"
        aria-label="Loading more cards"
      />
    </div>
  )
}
