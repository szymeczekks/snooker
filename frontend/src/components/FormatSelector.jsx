import { Controller } from 'react-hook-form'

const FORMATS = ['BO5', 'BO7', 'BO9', 'BO11', 'BO13', 'BO17', 'BO19', 'BO25']

function FormatSelector({ name, label, control, error }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <p
          className="text-xs uppercase tracking-wider"
          style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)' }}
        >
          {label}
        </p>
      )}
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <div className="grid grid-cols-4 gap-2">
            {FORMATS.map((format) => {
              const isActive = field.value === format
              return (
                <button
                  key={format}
                  type="button"
                  onClick={() => field.onChange(format)}
                  className="py-2 rounded-[8px] text-xs transition-all"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    background: isActive ? 'rgba(200, 240, 96, 0.1)' : 'rgba(255,255,255,0.04)',
                    border: isActive ? '0.5px solid rgba(200, 240, 96, 0.4)' : '0.5px solid var(--color-border)',
                    color: isActive ? 'var(--color-accent)' : 'var(--color-text-muted)',
                  }}
                >
                  {format}
                </button>
              )
            })}
          </div>
        )}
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

export default FormatSelector