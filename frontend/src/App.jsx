import HomePage from "./pages/HomePage"

function App() {
	return (
		<div className="relative min-h-screen overflow-hidden bg-bg flex justify-center">
			<div
				className="absolute rounded-full pointer-events-none z-0"
				style={{
					width: '600px',
					height: '600px',
					background: 'var(--color-accent-dim)',
					filter: 'blur(120px)',
					top: '50%',
					left: '50%',
					transform: 'translate(-50%, -50%)',
				}}
			/>
			<div className="relative z-10 w-full max-w-7xl px-4">
				<div className="py-5">
					<p
						className="text-xs tracking-widest uppercase mb-1 font-mono text-text-faint"
					>
						Analizator Value w snookerze
					</p>
					<h1 className="text-3xl font-bold tracking-tight font-display text-text-primary">
						<span className='text-accent'>Analiza</span>
						{' '}Meczu
					</h1>
				</div>
				<HomePage></HomePage>
			</div>
		</div>
	)
}

export default App
