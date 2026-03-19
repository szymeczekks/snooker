export default function MatchInfoCard({ match, onReset }) {
    const getInitials = (player) =>
        `${player.name?.[0] ?? ''}${player.surname?.[0] ?? ''}`

    return (
        <div
            className="flex items-center justify-between gap-4 w-full mb-5"
        >
            <PlayerSlot player={match.player1} />

            <div className="flex flex-col items-center gap-1 flex-1">
                <span
                    className="text-xs uppercase tracking-widest"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}
                >
                    vs
                </span>
                <span className="text-sm font-medium text-center">{match.eventName}</span>
                <span
                    className="text-xs uppercase tracking-wider"
                    style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-text-faint)' }}
                >
                    {match.roundName}
                </span>
                <span
                    className="text-xs px-2 py-0.5 rounded mt-1"
                    style={{ fontFamily: 'var(--font-mono)', color: '#AACC22', border: '0.5px solid #AACC22' }}
                >
                    {match.format}
                </span>
            </div>

            <PlayerSlot player={match.player2} />
        </div>
    )

    function PlayerSlot({ player }) {
        return (
            <div className="flex flex-col items-center gap-2" style={{ minWidth: '80px' }}>
                {player.photo ? (
                    <img
                        src={player.photo}
                        alt={`${player.name} ${player.surname}`}
                        className="rounded-full object-cover"
                        style={{ width: '120px', height: '120px', border: '0.5px solid var(--color-border)' }}
                        onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                    />
                ) : null}
                <div
                    className="rounded-full items-center justify-center text-sm font-medium"
                    style={{
                        width: '120px', height: '120px',
                        background: 'var(--color-bg-input)',
                        border: '0.5px solid var(--color-border)',
                        display: player.photo ? 'none' : 'flex',
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--color-text-faint)',
                    }}
                >
                    {getInitials(player)}
                </div>
                <span className="text-xs font-medium text-center">
                    {player.name} {player.surname}
                </span>
            </div>
        )
    }
}