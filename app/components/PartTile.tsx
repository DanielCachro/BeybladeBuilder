import React from 'react'

type PartTileProps = {
	label: string
	part: {
		id: string
		name: string
		isFake: boolean
		quantity: number
		image?: string | null
	} | null
	isExtra?: boolean
	usageMap?: Map<string, number>
	placeholder?: string
}

export default function PartTile({label, part, isExtra, usageMap, placeholder}: PartTileProps) {
	if (!part) {
		if (placeholder) {
			return (
				<div className='flex flex-col items-center justify-center p-2 rounded bg-slate-800/50 text-slate-500 border border-slate-700/50 min-h-24'>
					<span className='text-[10px] font-bold opacity-70 mb-1'>{label}</span>
					<span className='font-medium text-slate-400 text-[10px] text-center italic leading-tight'>{placeholder}</span>
				</div>
			)
		}

		return (
			<div className='flex flex-col items-center justify-center p-2 rounded bg-red-900/20 text-red-300 border border-red-900/30 min-h-24'>
				<span className='text-[10px] font-bold opacity-70 mb-1'>{label}</span>
				<span className='font-medium text-red-400 italic text-xs'>Missing</span>
			</div>
		)
	}

	const usedAll = usageMap ? usageMap.get(part.id) || 0 : 1
	const isLowStock = part.quantity <= 0 || part.quantity < usedAll

	return (
		<div
			className={`flex flex-col items-center p-2 rounded relative overflow-hidden group/tile ${
				isLowStock
					? 'bg-orange-900/20 text-orange-200 border border-orange-700/30'
					: 'bg-slate-900/30 text-slate-300 border border-slate-700/30'
			}`}>
			<span className='text-[10px] font-bold opacity-50 uppercase tracking-wider mb-2 z-10'>{label}</span>

			<div className={`flex-1 flex items-center justify-center mb-2 z-10 w-full relative ${isExtra ? 'h-12' : 'h-16'}`}>
				{part.image ? (
					/* eslint-disable-next-line @next/next/no-img-element */
					<img src={part.image} alt={part.name} className='w-full h-full object-contain drop-shadow-md' />
				) : (
					<div className='w-full h-full flex items-center justify-center bg-slate-950/20 rounded text-xs text-slate-600'>
						No Img
					</div>
				)}
			</div>

			<span className='font-bold text-xs text-center line-clamp-2 min-h-[2.5em] z-10 px-1 leading-tight'>
				{part.name}
			</span>

			{/* Status Badges */}
			<div className='absolute top-8 right-1 flex flex-col gap-1 items-end z-20'>
				{part.isFake && (
					<span className='text-[8px] font-bold px-1 rounded bg-red-900/80 text-red-100 border border-red-500/50'>
						COUNTERFEIT
					</span>
				)}
				{isLowStock && (
					<span className='text-[8px] font-bold px-1 rounded bg-orange-600 text-white shadow-sm'>LOW STOCK</span>
				)}
			</div>
		</div>
	)
}
