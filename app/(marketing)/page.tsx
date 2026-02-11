import Link from 'next/link'

export default function LandingPage() {
	return (
		<main className='min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-100 p-4 font-sans'>
			<div className='max-w-2xl text-center space-y-8'>
				<h1 className='text-4xl font-bold'>Beyblade X Builder</h1>
				<p className='text-xl text-slate-300'>
					Manage your inventory, create builds, and track your decks with the ultimate Beyblade X companion app.
				</p>
				<Link
					href='/auth/login'
					className='inline-block bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-lg transition-colors'>
					Login
				</Link>
			</div>
		</main>
	)
}
