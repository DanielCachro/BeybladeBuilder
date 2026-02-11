'use client'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import Image from 'next/image'
import {motion} from 'framer-motion'
import {useState, useEffect, useRef} from 'react'
import {PartWithUsage} from '../../actions'
import SearchBar from './SearchBar'
import AlertDialog, {AlertType} from './AlertDialog'
import {parseStats} from '@/utils/stats'

type PartPickerProps = {
	parts: PartWithUsage[]
	type: string
	search: string
	onSelect: (part: PartWithUsage) => void
	onClose: () => void
	// Optional override for calculating availability (e.g. for Deck builder)
	getAvailableCount?: (part: PartWithUsage) => number
}

export default function PartPicker({parts, type, search, onSelect, onClose, getAvailableCount}: PartPickerProps) {
	const [searchQuery, setSearchQuery] = useState(search)
	const [visibleCount, setVisibleCount] = useState(20)
	// Track previous type to reset pagination if type changes (Render-Cycle State Update)
	const [prevType, setPrevType] = useState(type)
	if (type !== prevType) {
		setPrevType(type)
		setVisibleCount(20)
	}

	const observerTarget = useRef<HTMLDivElement>(null)
	const [alertState, setAlertState] = useState<{isOpen: boolean; title: string; message: string; type: AlertType}>({
		isOpen: false,
		title: '',
		message: '',
		type: 'info',
	})

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const showAlert = (title: string, message: string, type: AlertType = 'info') => {
		setAlertState({isOpen: true, title, message, type})
	}

	const handleSearchChange = (val: string) => {
		setSearchQuery(val)
		setVisibleCount(20)
	}

	// Helper to calculate available count consistently
	const getAvailable = (p: PartWithUsage) => {
		if (getAvailableCount) return getAvailableCount(p)

		const totalOwned = p.quantity
		return totalOwned - p.usedInFreeBuilds
	}

	const filteredParts = parts
		.filter(p => p.type === type && p.name.toLowerCase().includes(searchQuery.toLowerCase()))
		.sort((a, b) => {
			const totalA = getAvailable(a)
			const totalB = getAvailable(b)

			if (totalA !== totalB) {
				return totalB - totalA // Descending by available quantity
			}
			return a.name.localeCompare(b.name) // Ascending by name
		})

	const visibleParts = filteredParts.slice(0, visibleCount)

	useEffect(() => {
		const observer = new IntersectionObserver(
			entries => {
				if (entries[0].isIntersecting) {
					setVisibleCount(prev => Math.min(prev + 20, filteredParts.length))
				}
			},
			{threshold: 0.1, rootMargin: '100px'},
		)

		if (observerTarget.current) {
			observer.observe(observerTarget.current)
		}

		return () => observer.disconnect()
	}, [filteredParts.length])

	return (
		<div
			className='fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4'
			onClick={onClose}>
			<AlertDialog
				isOpen={alertState.isOpen}
				onClose={() => setAlertState(prev => ({...prev, isOpen: false}))}
				title={alertState.title}
				message={alertState.message}
				type={alertState.type}
			/>
			<motion.div
				onClick={e => e.stopPropagation()}
				initial={{scale: 0.9, opacity: 0}}
				animate={{scale: 1, opacity: 1}}
				className='bg-slate-900 w-full max-w-5xl max-h-[85vh] rounded-2xl border border-slate-700 flex flex-col overflow-hidden shadow-2xl shadow-black'>
				<div className='p-4 border-b border-slate-700 flex flex-wrap sm:flex-nowrap justify-between items-center bg-slate-800 gap-3 sm:gap-4'>
					<h3 className='text-xl font-bold text-white capitalize shrink-0 order-1'>
						Select {type.replace('_', ' ').toLowerCase()}
					</h3>
					<div className='w-full sm:w-auto sm:flex-1 sm:max-w-md order-3 sm:order-2'>
						<SearchBar value={searchQuery} onChange={handleSearchChange} />
					</div>
					<button
						onClick={onClose}
						className='text-slate-400 hover:text-white px-3 py-1 rounded hover:bg-slate-700 transition-colors cursor-pointer shrink-0 order-2 sm:order-3'>
						Close
					</button>
				</div>

				<div className='p-4 overflow-y-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3'>
					{visibleParts.map(part => {
						const available = getAvailable(part)
						const isMissing = available <= 0
						const stats = parseStats(part.stats)

						return (
							<button
								key={part.id}
								onClick={() => onSelect(part)}
								className={`
                  group relative flex flex-col min-h-64 h-full rounded-xl overflow-hidden border border-slate-700 bg-slate-800/50 
                  hover:border-blue-500 hover:bg-slate-800 transition-all shadow-lg text-left
                `}>
								{/* Part Image & Name Header */}
								<div className='relative flex-1 p-2 sm:p-3 flex flex-col items-center gap-2 w-full'>
									{part.isCX && (
										<span className='absolute top-2 right-2 z-10 text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-600 text-white shadow-sm'>
											CX
										</span>
									)}

									<div className='relative w-full h-20 sm:h-24 flex items-center justify-center bg-slate-900/30 rounded-lg shrink-0'>
										{part.image ? (
											/* eslint-disable-next-line @next/next/no-img-element */
											<img
												src={part.image}
												alt={part.name}
												className='w-full h-full object-contain p-2 group-hover:scale-110 transition-transform duration-300'
											/>
										) : (
											<span className='text-xs text-slate-600 font-mono'>No Image</span>
										)}
									</div>

									<div className='w-full text-center'>
										<div className='font-bold text-slate-100 text-sm leading-tight line-clamp-2 min-h-[2.5em] flex items-center justify-center'>
											{part.name}
										</div>
									</div>

									{/* Stats Row */}
									<div className='flex gap-1 justify-center flex-wrap w-full mt-1'>
										{stats.ATK !== undefined && (
											<div className='flex flex-col items-center bg-slate-800/50 rounded px-1.5 py-0.5 min-w-7'>
												<span className='text-[7px] text-slate-500 font-bold'>ATK</span>
												<span className='text-[9px] text-slate-300 font-mono'>{stats.ATK}</span>
											</div>
										)}
										{stats.DEF !== undefined && (
											<div className='flex flex-col items-center bg-slate-800/50 rounded px-1.5 py-0.5 min-w-7'>
												<span className='text-[7px] text-slate-500 font-bold'>DEF</span>
												<span className='text-[9px] text-slate-300 font-mono'>{stats.DEF}</span>
											</div>
										)}
										{stats.STM !== undefined && (
											<div className='flex flex-col items-center bg-slate-800/50 rounded px-1.5 py-0.5 min-w-7'>
												<span className='text-[7px] text-slate-500 font-bold'>STM</span>
												<span className='text-[9px] text-slate-300 font-mono'>{stats.STM}</span>
											</div>
										)}
										{stats.Waga !== undefined && (
											<div className='flex flex-col items-center bg-slate-800/50 rounded px-1.5 py-0.5 min-w-7'>
												<span className='text-[7px] text-slate-500 font-bold'>WGT</span>
												<span className='text-[9px] text-slate-300 font-mono'>{stats.Waga}</span>
											</div>
										)}
									</div>
								</div>

								{/* Availability Footer */}
								<div
									className={`w-full p-2 border-t border-slate-700 bg-slate-900/50 flex flex-col items-center justify-center gap-1 shrink-0 ${
										isMissing ? 'opacity-75' : ''
									}`}>
									<span className='text-[10px] text-slate-400 uppercase font-bold tracking-wider'>Available</span>
									<div className='flex items-baseline gap-1'>
										<span
											className={`text-lg font-mono font-bold leading-none ${isMissing ? 'text-slate-500' : 'text-blue-400'}`}>
											{available}
										</span>
										<span className='text-[9px] text-slate-500'>/ {part.quantity}</span>
									</div>
								</div>
							</button>
						)
					})}

					{filteredParts.length === 0 && (
						<div className='col-span-full h-64 flex flex-col items-center justify-center text-slate-500 gap-2'>
							<div className='text-4xl'>🔍</div>
							<p>No parts found matching &quot;{search}&quot;</p>
						</div>
					)}

					{visibleCount < filteredParts.length && (
						<div ref={observerTarget} className='col-span-full h-10 flex justify-center items-center'>
							<div className='animate-pulse text-slate-600 text-xs'>Loading more...</div>
						</div>
					)}
				</div>
			</motion.div>
		</div>
	)
}
