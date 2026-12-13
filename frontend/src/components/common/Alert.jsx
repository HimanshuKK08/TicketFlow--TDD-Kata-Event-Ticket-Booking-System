export function Alert({ type = 'error', message, onClose }) {
  if (!message) return null;

  const styles =
    type === 'success'
      ? 'bg-green-50 border-green-200 text-green-800'
      : 'bg-red-50 border-red-200 text-red-800';

  return (
    <div
      role="alert"
      className={`flex items-center justify-between px-4 py-3 border rounded-md text-sm ${styles}`}
    >
      <span>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="ml-4 font-medium underline text-xs"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
