'use client'

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import Image from 'next/image'
import {motion} from 'framer-motion'
import {useState, useEffect, useRef} from 'react'
import {PartWithUsage, ensureFakePart} from '../actions'
import SearchBar from './SearchBar'
import AlertDialog, {AlertType} from './AlertDialog'
import {parseStats} from '../utils/stats'

type PartPickerProps = {
	parts: PartWithUsage[]
	type: string
	search: string
	onSelect: (part: PartWithUsage) => void
	onClose: () => void
	// Optional override for calculating availability (e.g. for Deck builder)
	getAvailableCount?: (part: PartWithUsage) => number
	allowFakes?: boolean
}

export default function PartPicker({
	parts,
	type,
	search,
	onSelect,
	onClose,
	getAvailableCount,
	allowFakes = true,
}: PartPickerProps) {
	// Group parts for display
	// We want to show ONE card per part name used
	// And inside that card allow selecting Real or Fake

	const [searchQuery, setSearchQuery] = useState(search)
	const [loadingFakes, setLoadingFakes] = useState<Set<string>>(new Set())
	const [visibleCount, setVisibleCount] = useState(20)
	const observerTarget = useRef<HTMLDivElement>(null)
	const [alertState, setAlertState] = useState<{isOpen: boolean; title: string; message: string; type: AlertType}>({
		isOpen: false,
		title: '',
		message: '',
		type: 'info',
	})

	const showAlert = (title: string, message: string, type: AlertType = 'info') => {
		setAlertState({isOpen: true, title, message, type})
	}

	useEffect(() => {
		setVisibleCount(20)
	}, [type, searchQuery]) // Reset visible count when search changes

	const handleSelectFake = async (part: PartWithUsage, fakeVariant?: PartWithUsage) => {
		if (fakeVariant) {
			onSelect(fakeVariant)
			return
		}

		// Create it if it doesn't exist
		setLoadingFakes(prev => new Set(prev).add(part.id))
		try {
			const newFake = await ensureFakePart(part.id)
			onSelect(newFake)
		} catch (error) {
			console.error('Failed to ensure fake part', error)
			showAlert('Error', 'Error creating counterfeit part entry', 'error')
		} finally {
			setLoadingFakes(prev => {
				const next = new Set(prev)
				next.delete(part.id)
				return next
			})
		}
	}

	const fakeParts = parts.filter(
		p => p.type === type && p.isFake && p.name.toLowerCase().includes(searchQuery.toLowerCase()),
	)

	// Create a map of fakes for quick lookup
	const fakesMap = new Map(fakeParts.map(p => [`${p.name}-${p.isCX ? 'CX' : ''}`, p]))

	// Helper to calculate available count consistently
	const getAvailable = (p: PartWithUsage) => {
		return getAvailableCount ? getAvailableCount(p) : p.quantity - p.usedInFreeBuilds
	}

	const genuineParts = parts
		.filter(p => p.type === type && !p.isFake && p.name.toLowerCase().includes(searchQuery.toLowerCase()))
		.sort((a, b) => {
			const fakeA = fakesMap.get(`${a.name}-${a.isCX ? 'CX' : ''}`)
			const totalA = getAvailable(a) + (fakeA ? getAvailable(fakeA) : 0)

			const fakeB = fakesMap.get(`${b.name}-${b.isCX ? 'CX' : ''}`)
			const totalB = getAvailable(b) + (fakeB ? getAvailable(fakeB) : 0)

			if (totalA !== totalB) {
				return totalB - totalA // Descending by total available quantity
			}
			return a.name.localeCompare(b.name) // Ascending by name
		})

	const visibleParts = genuineParts.slice(0, visibleCount)

	useEffect(() => {
		const observer = new IntersectionObserver(
			entries => {
				if (entries[0].isIntersecting) {
					setVisibleCount(prev => Math.min(prev + 20, genuineParts.length))
				}
			},
			{threshold: 0.1, rootMargin: '100px'},
		)

		if (observerTarget.current) {
			observer.observe(observerTarget.current)
		}

		return () => observer.disconnect()
	}, [genuineParts.length])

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
				<div className='p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800 gap-4'>
					<h3 className='text-xl font-bold text-white capitalize shrink-0'>
						Select {type.replace('_', ' ').toLowerCase()}
					</h3>
					<div className='flex-1 max-w-md'>
						<SearchBar value={searchQuery} onChange={setSearchQuery} />
					</div>
					<button
						onClick={onClose}
						className='text-slate-400 hover:text-white px-3 py-1 rounded hover:bg-slate-700 transition-colors cursor-pointer shrink-0'>
						Close
					</button>
				</div>

				<div className='p-4 overflow-y-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3'>
					{visibleParts.map(part => {
						const fakeVariant = fakesMap.get(`${part.name}-${part.isCX ? 'CX' : ''}`)

						const realAvailable = getAvailable(part)
						const fakeAvailable = fakeVariant ? getAvailable(fakeVariant) : 0

						const isRealMissing = realAvailable <= 0
						const isFakeMissing = fakeAvailable <= 0

						const stats = parseStats(part.stats)

						return (
							<div
								key={part.id}
								className={`
                  group relative flex flex-col min-h-72 rounded-xl overflow-hidden border border-slate-700 bg-slate-800/50 
                  hover:border-slate-500 hover:bg-slate-800 transition-all shadow-lg
                `}>
								{/* Part Image & Name Header */}
								<div className='relative  p-3 flex flex-col items-center gap-2'>
									{part.isCX && (
										<span className='absolute top-2 right-2 z-10 text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-600 text-white shadow-sm'>
											CX
										</span>
									)}

									<div className='relative w-full h-32 flex items-center justify-center bg-slate-900/30 rounded-lg'>
										{part.image ? (
											/* eslint-disable-next-line @next/next/no-img-element */
											<img
												src={part.image}
												alt={part.name}
												className='w-full h-full object-contain p-2 hover:scale-110 transition-transform duration-300'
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

								{/* Selection Actions */}
								<div className='grid grid-cols-2 divide-x divide-slate-700 border-t border-slate-700 mt-auto bg-slate-900/50'>
									{/* Real Button */}
									<button
										onClick={() => onSelect(part)}
										className={`
                      flex flex-col items-center justify-center p-2 transition-colors hover:bg-slate-800 cursor-pointer
                      ${isRealMissing ? 'opacity-50 grayscale' : 'hover:bg-blue-900/20'} ${!allowFakes ? 'col-span-full' : ''}
                    `}
										title={isRealMissing ? 'Out of Stock' : 'Select Genuine'}>
										<span
											className={`text-[10px] uppercase font-bold tracking-wider mb-0.5 ${isRealMissing ? 'text-slate-400' : 'text-blue-400'}`}>
											Original
										</span>
										<span
											className={`text-base font-mono font-bold leading-none ${isRealMissing ? 'text-slate-500' : 'text-slate-200'}`}>
											{realAvailable}
										</span>
									</button>

									{/* Fake Button */}
									{allowFakes && (
										<button
											onClick={() => handleSelectFake(part, fakeVariant)}
											disabled={loadingFakes.has(part.id)}
											className={`
                      flex flex-col items-center justify-center p-2 transition-colors hover:bg-slate-800 cursor-pointer
                      ${isFakeMissing ? 'opacity-50 grayscale' : 'hover:bg-red-900/20'}
                    `}
											title='Select Counterfeit'>
											<span
												className={`text-[10px] uppercase font-bold tracking-wider mb-0.5 ${!fakeVariant || isFakeMissing ? 'text-slate-400' : 'text-red-400'}`}>
												{loadingFakes.has(part.id) ? '...' : 'Counterfeit'}
											</span>
											<span
												className={`text-base font-mono font-bold leading-none ${!fakeVariant || isFakeMissing ? 'text-slate-500' : 'text-slate-200'}`}>
												{fakeAvailable}
											</span>
										</button>
									)}
								</div>
							</div>
						)
					})}

					{genuineParts.length === 0 && (
						<div className='col-span-full h-64 flex flex-col items-center justify-center text-slate-500 gap-2'>
							<div className='text-4xl'>🔍</div>
							<p>No parts found matching &quot;{search}&quot;</p>
						</div>
					)}

					{visibleCount < genuineParts.length && (
						<div ref={observerTarget} className='col-span-full h-10 flex justify-center items-center'>
							<div className='animate-pulse text-slate-600 text-xs'>Loading more...</div>
						</div>
					)}
				</div>
			</motion.div>
		</div>
	)
}
