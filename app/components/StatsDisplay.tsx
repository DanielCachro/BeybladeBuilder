'use client'

import {Stats} from '../utils/stats'
import {motion} from 'framer-motion'

interface StatsDisplayProps {
	stats: Stats
	compact?: boolean
}

// Max values for calculating bar percentage (estimated)
const MAX_VALUES = {
	ATK: 130,
	DEF: 130,
	STM: 130,
	DASH: 80,
	'B-RES': 100,
}

const STAT_COLORS = {
	ATK: {text: 'text-red-500', bg: 'bg-red-500'},
	DEF: {text: 'text-blue-500', bg: 'bg-blue-500'},
	STM: {text: 'text-green-500', bg: 'bg-green-500'},
	DASH: {text: 'text-yellow-500', bg: 'bg-yellow-500'},
	'B-RES': {text: 'text-purple-500', bg: 'bg-purple-500'},
}

export default function StatsDisplay({stats, compact = false}: StatsDisplayProps) {
	const renderBar = (label: keyof typeof STAT_COLORS, value: number, max: number) => {
		const percentage = Math.min((value / max) * 100, 100)
		const colors = STAT_COLORS[label]

		if (compact) {
			return (
				<div className='flex items-center gap-2 text-xs'>
					<span className={`font-bold w-10 ${colors.text}`}>{label}</span>
					<div className='flex-1 h-2 bg-slate-800 rounded-full overflow-hidden'>
						<motion.div initial={{width: 0}} animate={{width: `${percentage}%`}} className={`h-full ${colors.bg}`} />
					</div>
					<span className='w-6 text-right font-mono text-slate-300'>{value}</span>
				</div>
			)
		}

		return (
			<div className='mb-2'>
				<div className='flex justify-between mb-1 text-sm'>
					<span className={`font-bold ${colors.text}`}>{label}</span>
					<span className='font-mono font-bold text-slate-200'>{value}</span>
				</div>
				<div className='h-3 bg-slate-800 rounded-full overflow-hidden'>
					<motion.div
						initial={{width: 0}}
						animate={{width: `${percentage}%`}}
						transition={{duration: 0.5, ease: 'easeOut'}}
						className={`h-full ${colors.bg}`}
					/>
				</div>
			</div>
		)
	}

	return (
		<div className={`bg-slate-900/50 rounded-lg border border-slate-700/50 ${compact ? 'p-2' : 'p-4'}`}>
			<div className='grid gap-x-4 gap-y-1 md:grid-cols-2'>
				{/* Main Stats */}
				<div className='space-y-1'>
					{renderBar('ATK', stats.ATK, MAX_VALUES.ATK)}
					{renderBar('DEF', stats.DEF, MAX_VALUES.DEF)}
					{renderBar('STM', stats.STM, MAX_VALUES.STM)}
				</div>

				{/* Secondary Stats */}
				<div className='space-y-1'>
					{renderBar('DASH', stats.DASH, MAX_VALUES.DASH)}
					{renderBar('B-RES', stats['B-RES'], MAX_VALUES['B-RES'])}

					{/* Weight Display - No Bar */}
					<div className={`flex justify-between items-center ${compact ? 'text-xs pt-1' : 'pt-2'}`}>
						<span className='text-slate-400 font-bold'>Weight</span>
						<span className='text-slate-200 font-mono font-bold'>{stats.Waga}g</span>
					</div>
				</div>
			</div>
		</div>
	)
}
