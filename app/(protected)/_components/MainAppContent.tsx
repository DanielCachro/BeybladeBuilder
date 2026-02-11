'use client'

import {useState} from 'react'
import {motion} from 'framer-motion'
import {Package, RefreshCw, Trophy, LogOut} from 'lucide-react'
import Inventory from './Inventory'
import FreeBuilder from './FreeBuilder'
import DeckBuilder from './DeckBuilder'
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

export default function MainAppContent({initialParts, initialBuilds, initialDecks}: Props) {
	const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('inventory')

	return (
		<div>
			<div className='flex items-center justify-between mb-8 relative'>
				<div className='flex items-center justify-start flex-1 min-w-0'>
					<div className='hidden sm:flex items-center gap-2 px-4 py-2 opacity-0 pointer-events-none'>
						<LogOut size={20} />
					</div>
				</div>

				<div className='bg-slate-900 p-1 rounded-xl flex gap-1 shadow-xl shadow-black/20 shrink-0'>
					{TABS.map(tab => (
						<button
							key={tab.id}
							onClick={() => setActiveTab(tab.id)}
							className={`
                relative px-6 sm:px-6 py-3 rounded-lg flex items-center gap-2 font-medium transition-colors cursor-pointer
                ${activeTab === tab.id ? 'text-white' : 'text-slate-400 hover:text-slate-200'}
              `}>
							{activeTab === tab.id && (
								<motion.div
									layoutId='activeTab'
									className='absolute inset-0 bg-blue-600 rounded-lg shadow-lg'
									transition={{type: 'spring', bounce: 0.2, duration: 0.6}}
								/>
							)}
							<span className='relative z-10 flex items-center gap-2'>
								<tab.icon className='w-5 h-5 sm:w-4.5 sm:h-4.5' />
								<span className='hidden sm:inline'>{tab.label}</span>
							</span>
						</button>
					))}
				</div>

				<div className='flex items-center justify-end flex-1'>
					<a
						href='/auth/logout'
						className='flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-red-400 transition-colors bg-slate-900/50 hover:bg-slate-900 rounded-lg'
						title='Logout'>
						<LogOut size={20} />
					</a>
				</div>
			</div>

			<motion.div
				key={activeTab}
				initial={{opacity: 0, y: 20}}
				animate={{opacity: 1, y: 0}}
				transition={{duration: 0.4}}>
				{activeTab === 'inventory' && <Inventory parts={initialParts} />}
				{activeTab === 'builder' && <FreeBuilder parts={initialParts} builds={initialBuilds} />}
				{activeTab === 'decks' && <DeckBuilder parts={initialParts} decks={initialDecks} />}
			</motion.div>
		</div>
	)
}
