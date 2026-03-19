function Input({ name, label, placeholder, error, register, type = 'text' }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={name}
          className="text-xs uppercase tracking-wider"
          style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)' }}
        >
          {label}
        </label>
      )}
      <input
        id={name}
        type={type}
        placeholder={placeholder}
        autoComplete="off"
        step={type === 'number' ? '0.01' : undefined}
        className="w-full px-3 py-2.5 rounded-[8px] text-sm outline-none transition-all"
        style={{
          background: 'rgba(255,255,255,0.05)',
          border: '0.5px solid var(--color-border)',
          color: 'var(--color-text-secondary)',
          fontFamily: 'var(--font-display)',
        }}
        {...register(name, { valueAsNumber: type === 'number', required: 'To pole jest wymagane' })}
      />
      {error && (
        <p
          className="text-xs"
          style={{ fontFamily: 'var(--font-mono)', color: '#f87171' }}
        >
          {error}
        </p>
      )}
    </div>
  )
}

export default Input