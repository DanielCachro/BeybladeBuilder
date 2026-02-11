import Image from 'next/image'
import {getParts, getFreeBuilds, getDecks} from '@/app/actions'
import MainApp from '@/app/(protected)/dashboard/MainApp'

export const dynamic = 'force-dynamic'

export default async function Page() {
	const [parts, builds, decks] = await Promise.all([getParts(), getFreeBuilds(), getDecks()])

	return (
		<main className='min-h-screen bg-slate-950 text-slate-100 p-4 font-sans selection:bg-purple-500/30'>
			<div className='max-w-7xl mx-auto'>
				<div className='flex justify-center mb-10'>
					<Image src='/logo.png' alt='Beyblade Builder' width={511} height={100} className='h-48 object-contain' />
				</div>
				<MainApp initialParts={parts} initialBuilds={builds} initialDecks={decks} />
			</div>
		</main>
	)
}
