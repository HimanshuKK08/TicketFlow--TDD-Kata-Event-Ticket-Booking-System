export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="py-10 text-center text-sm text-gray-600" role="status">
      {label}
    </div>
  );
}
