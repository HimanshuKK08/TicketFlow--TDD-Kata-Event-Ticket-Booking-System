export function EmptyState({ title, description, action }) {
  return (
    <div className="py-12 px-6 text-center bg-surface border border-indigo-brand/15 rounded-xl">
      <h3 className="text-lg font-semibold text-indigo-brand font-display">
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-sm text-indigo-brand/70">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
