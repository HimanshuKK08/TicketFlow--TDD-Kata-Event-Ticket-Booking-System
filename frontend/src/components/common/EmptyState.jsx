export function EmptyState({ title, description, action }) {
  return (
    <div className="py-12 px-6 text-center bg-white border border-gray-200 rounded-lg">
      <h3 className="text-base font-medium text-gray-900">{title}</h3>
      {description && (
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
