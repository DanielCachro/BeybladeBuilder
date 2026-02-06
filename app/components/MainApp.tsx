'use client'

import dynamic from 'next/dynamic'
import {Package, RefreshCw, Trophy} from 'lucide-react'
import {PartWithUsage} from '../actions'

type Props = {
	initialParts: PartWithUsage[]
	initialBuilds: Awaited<ReturnType<typeof import('../actions').getFreeBuilds>>
	initialDecks: Awaited<ReturnType<typeof import('../actions').getDecks>>
}

const TABS = [
	{id: 'inventory', label: 'Inventory', icon: Package},
	{id: 'builder', label: 'Free Build', icon: RefreshCw},
	{id: 'decks', label: 'Tournament Decks', icon: Trophy},
] as const

const MainAppContent = dynamic(() => import('./MainAppContent'), {
	ssr: false,
	loading: () => (
		<div>
			<div className='flex justify-center mb-8'>
				<div className='bg-slate-900 p-1 rounded-xl flex gap-1 shadow-xl shadow-black/20'>
					{TABS.map(tab => (
						<button
							key={tab.id}
							disabled
							className={`
				relative px-6 py-3 rounded-lg flex items-center gap-2 font-medium transition-colors
				${true ? 'text-white' : 'text-slate-400 hover:text-slate-200'}
			  `}>
							<span className='relative z-10 flex items-center gap-2'>
								<tab.icon size={18} />
								{tab.label}
							</span>
						</button>
					))}
				</div>
			</div>
			<div>
				<div>Loading...</div>
			</div>
		</div>
	),
})

export default function MainApp({initialParts, initialBuilds, initialDecks}: Props) {
	return <MainAppContent initialParts={initialParts} initialBuilds={initialBuilds} initialDecks={initialDecks} />
}
