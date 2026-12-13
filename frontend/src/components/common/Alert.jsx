export function Alert({ type = 'error', message, onClose }) {
  if (!message) return null;

  const isSuccess = type === 'success';
  const styles = isSuccess
    ? 'bg-indigo-brand/5 border-indigo-brand/25 text-indigo-brand'
    : 'bg-rose-brand/10 border-rose-brand/35 text-indigo-brand';

  return (
    <div
      role="alert"
      className={`flex items-center justify-between gap-3 px-4 py-3 border rounded-lg text-sm ${styles}`}
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold text-white shrink-0 ${
            isSuccess ? 'bg-indigo-brand' : 'bg-rose-brand'
          }`}
        >
          {isSuccess ? '✓' : '!'}
        </span>
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="ml-2 font-medium underline text-xs text-indigo-brand hover:text-rose-brand shrink-0"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
