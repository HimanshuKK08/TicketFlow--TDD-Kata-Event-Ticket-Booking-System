export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="py-10 text-center text-sm text-indigo-brand/70" role="status">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            aria-hidden="true"
            className="bg-surface border border-indigo-brand/10 rounded-xl overflow-hidden animate-pulse"
          >
            <div className="h-24 bg-indigo-brand/15" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-indigo-brand/10 rounded w-3/4" />
              <div className="h-3 bg-indigo-brand/10 rounded w-1/2" />
              <div className="h-9 bg-indigo-brand/10 rounded w-full mt-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
