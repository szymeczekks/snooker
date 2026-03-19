function AutocompleteInput({ name, label, placeholder, suggestions = [], onSearch, onSelect, error, register }) {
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
      <div className="relative">
        <input
          id={name}
          type="text"
          placeholder={placeholder}
          autoComplete="off"
          className="w-full px-3 py-2.5 rounded-[8px] text-sm outline-none transition-all"
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '0.5px solid var(--color-border)',
            color: 'var(--color-text-secondary)',
            fontFamily: 'var(--font-display)',
          }}
          {...register(name, { onChange: (e) => onSearch?.(e.target.value) })}
        />
        {suggestions.length > 0 && (
          <ul
            className="absolute w-full mt-1 rounded-[8px] overflow-hidden z-20"
            style={{
              background: '#16181c',
              border: '0.5px solid var(--color-border)',
            }}
          >
            {suggestions.map((s, i) => (
              <li
                key={i}
                className="px-3 py-2.5 text-sm cursor-pointer transition-colors"
                style={{
                  fontFamily: 'var(--font-display)',
                  color: 'var(--color-text-secondary)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                onMouseDown={() => onSelect?.(s)}
              >
                {s.label}
              </li>
            ))}
          </ul>
        )}
      </div>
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

export default AutocompleteInput