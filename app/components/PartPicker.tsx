'use client'

import {motion} from 'framer-motion'
import {PartWithUsage, ensureFakePart} from '../actions'
import {useState} from 'react'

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
	// Group parts for display
	// We want to show ONE card per part name used
	// And inside that card allow selecting Real or Fake

	const [loadingFakes, setLoadingFakes] = useState<Set<string>>(new Set())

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
			alert('Error creating counterfeit part entry')
		} finally {
			setLoadingFakes(prev => {
				const next = new Set(prev)
				next.delete(part.id)
				return next
			})
		}
	}

	const genuineParts = parts.filter(
		p => p.type === type && !p.isFake && p.name.toLowerCase().includes(search.toLowerCase()),
	)
	const fakeParts = parts.filter(
		p => p.type === type && p.isFake && p.name.toLowerCase().includes(search.toLowerCase()),
	)

	// Create a map of fakes for quick lookup
	const fakesMap = new Map(fakeParts.map(p => [`${p.name}-${p.isCX ? 'CX' : ''}`, p]))

	return (
		<div className='fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4'>
			<motion.div
				initial={{scale: 0.9, opacity: 0}}
				animate={{scale: 1, opacity: 1}}
				className='bg-slate-900 w-full max-w-4xl max-h-[80vh] rounded-2xl border border-slate-700 flex flex-col overflow-hidden shadow-2xl shadow-black'>
				<div className='p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800'>
					<h3 className='text-xl font-bold text-white'>Select {type.replace('_', ' ')}</h3>
					<button
						onClick={onClose}
						className='text-slate-400 hover:text-white px-3 py-1 rounded hover:bg-slate-700 transition-colors'>
						Close
					</button>
				</div>

				<div className='p-4 overflow-y-auto grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3'>
					{genuineParts.map(part => {
						const fakeVariant = fakesMap.get(`${part.name}-${part.isCX ? 'CX' : ''}`)

						const realAvailable = getAvailableCount ? getAvailableCount(part) : part.quantity - part.usedInFreeBuilds
						const fakeAvailable = fakeVariant
							? getAvailableCount
								? getAvailableCount(fakeVariant)
								: fakeVariant.quantity - fakeVariant.usedInFreeBuilds
							: 0

						const isRealMissing = realAvailable <= 0
						const isFakeMissing = fakeAvailable <= 0

						const hasReal = part.quantity > 0
						const hasFake = fakeVariant && fakeVariant.quantity > 0

						// If user has NEITHER, show disabled state or maybe hidden?
						// Usually pickers show everything but grayed out.

						return (
							<div
								key={part.id}
								className={`p-3 rounded-xl border text-left bg-slate-800 transition-all flex flex-col h-full border-slate-700`}>
								<div className='flex items-center justify-between mb-2'>
									{part.isCX && (
										<span className='text-[8px] px-1 rounded border border-purple-500 text-purple-200 bg-purple-900/50'>
											CX
										</span>
									)}
									{!part.isCX && <span></span>}
								</div>

								<div className='font-bold text-white text-sm truncate mb-auto'>{part.name}</div>

								<div className='mt-3 space-y-1.5'>
									{/* Real Button */}
									<button
										onClick={() => onSelect(part)}
										className={`w-full text-xs flex justify-between items-center p-1.5 rounded border transition-colors
                                            ${
																							isRealMissing
																								? 'border-slate-600 bg-slate-800/20 text-slate-300 hover:bg-slate-800 hover:text-white hover:border-slate-500'
																								: 'border-blue-700 bg-blue-900/30 text-blue-100 hover:bg-blue-900/50 hover:border-blue-500'
																						}
                                        `}>
										<span className='font-bold opacity-70'>ORIGINAL</span>
										<span className='font-mono'>{realAvailable}</span>
									</button>

									{/* Fake Button */}
									<button
										onClick={() => handleSelectFake(part, fakeVariant)}
										disabled={loadingFakes.has(part.id)}
										className={`w-full text-xs flex justify-between items-center p-1.5 rounded border transition-colors
                                            ${
																							!fakeVariant || isFakeMissing || loadingFakes.has(part.id)
																								? 'border-slate-600 bg-slate-800/20 text-slate-300 hover:bg-slate-800 hover:text-white hover:border-slate-500'
																								: 'border-red-800 bg-red-900/20 text-red-100 hover:bg-red-900/40 hover:border-red-500'
																						}
                                        `}>
										<span className='font-bold opacity-70'>
											{loadingFakes.has(part.id) ? 'CREATING...' : 'COUNTERFEIT'}
										</span>
										<span className='font-mono'>{fakeAvailable}</span>
									</button>
								</div>
							</div>
						)
					})}

					{genuineParts.length === 0 && (
						<div className='col-span-full text-center p-8 text-slate-500'>No parts found matching filters</div>
					)}
				</div>
			</motion.div>
		</div>
	)
}
