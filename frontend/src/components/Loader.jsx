export default function Loader({ text = 'Ładowanie...' }) {
    return (
        <div className="flex flex-col items-center justify-center gap-6 py-12">
            <div className="flex items-end gap-3" style={{ height: '48px' }}>
                {[
                    { color: '#f0ede6', delay: '0s' },
                    { color: '#c8f060', delay: '0.15s' },
                    { color: '#f0ede6', delay: '0.3s' },
                ].map((ball, i) => (
                    <div
                        key={i}
                        className="rounded-full"
                        style={{
                            width: '18px',
                            height: '18px',
                            background: ball.color,
                            animation: `bounce 0.9s ease-in-out infinite`,
                            animationDelay: ball.delay,
                        }}
                    />
                ))}
            </div>
            <p
                className="text-xs uppercase tracking-widest"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}
            >
                {text}
            </p>
        </div>
    )
}