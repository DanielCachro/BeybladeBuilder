'use client'

import dynamic from 'next/dynamic'
import {Package, RefreshCw, Trophy} from 'lucide-react'
import {PartWithUsage} from '../../actions'

type Props = {
	initialParts: PartWithUsage[]
	initialBuilds: Awaited<ReturnType<typeof import('../../actions').getFreeBuilds>>
	initialDecks: Awaited<ReturnType<typeof import('../../actions').getDecks>>
}

const TABS = [
	{id: 'inventory', label: 'Inventory', icon: Package},
	{id: 'builder', label: 'Free Build', icon: RefreshCw},
	{id: 'decks', label: 'Tournament Decks', icon: Trophy},
] as const

const MainAppContent = dynamic(() => import('../_components/MainAppContent'), {
	ssr: false,
	loading: () => (
		<div>
			<div className='flex items-center justify-between mb-8'>
				<div className='flex items-center justify-start flex-1 min-w-0'>
					<div className='hidden sm:block w-13' />
				</div>

				<div className='bg-slate-900 p-1 rounded-xl flex gap-1 shadow-xl shadow-black/20 shrink-0'>
					{TABS.map(tab => (
						<button
							key={tab.id}
							disabled
							className={`
				relative px-6 sm:px-6 py-3 rounded-lg flex items-center gap-2 font-medium transition-colors
				${true ? 'text-white' : 'text-slate-400 hover:text-slate-200'}
			  `}>
							<span className='relative z-10 flex items-center gap-2'>
								<tab.icon className='w-5 h-5 sm:w-4.5 sm:h-4.5' />
								<span className='hidden sm:inline'>{tab.label}</span>
							</span>
						</button>
					))}
				</div>

				<div className='flex items-center justify-end flex-1'>
					<div className='w-13 h-13 bg-slate-900/50 rounded-lg animate-pulse' />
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
