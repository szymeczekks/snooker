import { useState } from 'react'

export default function AnalysisSection({ label, children, defaultOpen = false }) {
    const [open, setOpen] = useState(defaultOpen)

    return (
        <div
            className="rounded-2xl overflow-hidden"
            style={{ background: 'var(--color-bg-card)', border: '0.5px solid var(--color-border)' }}
        >
            <button
                onClick={() => setOpen(o => !o)}
                className="w-full flex items-center justify-between px-5 py-4 transition-colors"
                style={{ background: 'transparent' }}
            >
                <span
                    className="text-xs uppercase tracking-wider"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}
                >
                    {label}
                </span>
                <span
                    className="text-xs transition-transform duration-200"
                    style={{
                        color: 'var(--color-text-faint)',
                        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                        display: 'inline-block'
                    }}
                >
                    ▼
                </span>
            </button>
            {open && (
                <div
                    className="px-5 pb-5"
                    style={{ borderTop: '0.5px solid var(--color-border)' }}
                >
                    {children}
                </div>
            )}
        </div>
    )
}