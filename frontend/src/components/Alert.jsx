function Alert({ kind = 'error', children }) {
  const styles =
    kind === 'success'
      ? 'bg-ok-soft text-ok border-ok/20'
      : 'bg-danger-soft text-danger border-danger/20';

  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={`mb-4 rounded-lg border px-3 py-2 text-sm ${styles}`}
    >
      {children}
    </p>
  );
}

export default Alert;