function Button({ children, type = 'button', onClick, disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full py-3 rounded-[10px] text-sm font-bold tracking-wide transition-all active:scale-[0.99]"
      style={{
        background: disabled ? 'rgba(200, 240, 96, 0.3)' : 'var(--color-accent)',
        color: '#0a0b0d',
        fontFamily: 'var(--font-display)',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {children}
    </button>
  )
}

export default Button