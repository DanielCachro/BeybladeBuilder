'use client'

import {useState} from 'react'
import {motion, AnimatePresence} from 'framer-motion'
import {Trash, Trophy, Swords, Edit2, X} from 'lucide-react'
import {PartWithUsage, saveDeck, updateDeck, deleteDeck} from '../actions'
import PartPicker from './PartPicker'

type DeckWithRelations = Awaited<ReturnType<typeof import('../actions').getDecks>>[number]

// Helper to check if a single build in a deck is valid
function getBuildStatus(build: DeckWithRelations['builds'][number], usageMap?: Map<string, number>) {
	const missingParts: string[] = []
	const lowStockParts: string[] = []

	const checkStock = (part: {id: string; name: string; quantity: number} | null | undefined, type: string) => {
		if (!part) {
			missingParts.push(type)
			return
		}

		// Calculate total used in this deck vs quantity owned
		// If usageMap is provided, use it. Otherwise fall back to simple quantity check (for safety)
		const usedInDeck = usageMap ? usageMap.get(part.id) || 0 : 1

		// If we use more than we have (remaining < 0), or we have 0 or less to start with
		// Ideally: quantity >= usedInDeck
		if (part.quantity < usedInDeck || part.quantity <= 0) {
			lowStockParts.push(`${type} (${part.quantity} owned, ${usedInDeck} used)`)
		}
	}

	checkStock(build.blade, 'Blade')
	checkStock(build.ratchet, 'Ratchet')
	checkStock(build.bit, 'Bit')

	if (build.blade?.isCX && !build.assistBlade) missingParts.push('Assist Blade')
	// Assist check
	if (build.assistBlade) {
		const usedInDeck = usageMap ? usageMap.get(build.assistBlade.id) || 0 : 1
		if (build.assistBlade.quantity < usedInDeck || build.assistBlade.quantity <= 0) {
			lowStockParts.push(`Assist (${build.assistBlade.quantity} owned, ${usedInDeck} used)`)
		}
	}

	if (build.blade?.isCX && !build.lockChip) missingParts.push('Lock Chip')
	// Lock Chip check
	if (build.lockChip) {
		const usedInDeck = usageMap ? usageMap.get(build.lockChip.id) || 0 : 1
		if (build.lockChip.quantity < usedInDeck || build.lockChip.quantity <= 0) {
			lowStockParts.push(`Lock Chip (${build.lockChip.quantity} owned, ${usedInDeck} used)`)
		}
	}

	return {
		isValid: missingParts.length === 0 && lowStockParts.length === 0,
		isIncomplete: missingParts.length > 0,
		hasLowStock: lowStockParts.length > 0,
		messages: [...missingParts, ...lowStockParts],
	}
}

function calculateDeckUsage(builds: DeckWithRelations['builds']) {
	const usage = new Map<string, number>()
	const add = (id?: string) => {
		if (id) usage.set(id, (usage.get(id) || 0) + 1)
	}

	builds.forEach(b => {
		add(b.blade?.id)
		add(b.ratchet?.id)
		add(b.bit?.id)
		add(b.assistBlade?.id)
		add(b.lockChip?.id)
	})
	return usage
}

export default function DeckBuilder({parts, decks}: {parts: PartWithUsage[]; decks: DeckWithRelations[]}) {
	const [isCreating, setIsCreating] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [deckName, setDeckName] = useState('')
	const [buildCount, setBuildCount] = useState<3 | 4>(3)

	// Array of builds in the current deck being drafted
	// Using explicit slots
	const [currentBuilds, setCurrentBuilds] = useState<
		Array<{
			blade?: PartWithUsage | null
			ratchet?: PartWithUsage | null
			bit?: PartWithUsage | null
			assistBlade?: PartWithUsage | null
			lockChip?: PartWithUsage | null
		}>
	>([{}, {}, {}]) // Start with 3 empty slots

	const [activeSlot, setActiveSlot] = useState<{buildIndex: number; partType: string} | null>(null)

	const startEdit = (deck: DeckWithRelations) => {
		setEditingId(deck.id)
		setDeckName(deck.name)
		setBuildCount(deck.builds.length as 3 | 4)
		setCurrentBuilds(
			deck.builds.map(b => ({
				blade: b.blade as PartWithUsage | null,
				ratchet: b.ratchet as PartWithUsage | null,
				bit: b.bit as PartWithUsage | null,
				assistBlade: b.assistBlade as PartWithUsage | null,
				lockChip: b.lockChip as PartWithUsage | null,
			})),
		)
	}

	const handleBuildCountChange = (count: 3 | 4) => {
		setBuildCount(count)
		if (count === 3 && currentBuilds.length > 3) {
			setCurrentBuilds(currentBuilds.slice(0, 3))
		} else if (count === 4 && currentBuilds.length < 4) {
			setCurrentBuilds([...currentBuilds, {}])
		}
	}

	const handleSelectPart = (part: PartWithUsage) => {
		if (!activeSlot) return
		const {buildIndex, partType} = activeSlot

		const newBuilds = [...currentBuilds]
		const currentBuild = newBuilds[buildIndex]

		if (partType === 'BLADE') {
			if (!part.isCX) {
				currentBuild.assistBlade = null // Clear assist if incompatible
				currentBuild.lockChip = null // Clear lock chip if incompatible
			}
			currentBuild.blade = part
		} else if (partType === 'RATCHET') {
			currentBuild.ratchet = part
		} else if (partType === 'BIT') {
			currentBuild.bit = part
		} else if (partType === 'ASSIST_BLADE') {
			currentBuild.assistBlade = part
		} else if (partType === 'LOCK_CHIP') {
			currentBuild.lockChip = part
		}

		setCurrentBuilds(newBuilds)
		setActiveSlot(null)
	}

	const getAvailableCount = (part: PartWithUsage) => {
		// Total Owned (Originals only) - Used in CURRENT DECK draft
		// Ignores FreeBuilds as requested
		if (part.isFake) return 0 // Should be filtered out anyway

		let usedInDeck = 0
		currentBuilds.forEach(b => {
			if (b.blade?.id === part.id) usedInDeck++
			if (b.ratchet?.id === part.id) usedInDeck++
			if (b.bit?.id === part.id) usedInDeck++
			if (b.assistBlade?.id === part.id) usedInDeck++
			if (b.lockChip?.id === part.id) usedInDeck++
		})

		return part.quantity - usedInDeck
	}

	const handleSave = async () => {
		// Validate name
		if (!deckName) return alert('Deck name is required')

		// Map to simple ID structure for action
		const buildsData = currentBuilds.map(b => ({
			bladeId: b.blade?.id || null,
			ratchetId: b.ratchet?.id || null,
			bitId: b.bit?.id || null,
			assistBladeId: b.assistBlade?.id || null,
			lockChipId: b.lockChip?.id || null,
		}))

		if (editingId) {
			// Edit existing deck
			await updateDeck(editingId, {
				name: deckName,
				builds: buildsData,
			})
			setEditingId(null)
		} else {
			// Create new deck
			await saveDeck(deckName, buildsData)
		}

		setIsCreating(false)
		setDeckName('')
		setCurrentBuilds([{}, {}, {}])
		setBuildCount(3)
	}

	const handleDelete = async (id: string) => {
		if (confirm('Delete this deck?')) await deleteDeck(id)
	}

	// Filter parts to only originals for the picker
	const originalParts = parts.filter(p => !p.isFake)

	return (
		<div className='space-y-8'>
			<div className='flex justify-between items-center'>
				<h2 className='text-3xl font-bold text-white flex items-center gap-3'>
					<Trophy className='text-yellow-500' /> Tournament Decks
				</h2>
				<button
					onClick={() => setIsCreating(true)}
					className='bg-yellow-600 hover:bg-yellow-500 text-black font-bold px-4 py-2 rounded-lg flex items-center gap-2 transition-colors'>
					<Swords size={20} /> Create Deck
				</button>
			</div>

			<AnimatePresence>
				{(isCreating || editingId) && (
					<motion.div
						initial={{opacity: 0, height: 0}}
						animate={{opacity: 1, height: 'auto'}}
						exit={{opacity: 0, height: 0}}
						className='bg-slate-900 border border-yellow-700/50 p-6 rounded-2xl overflow-hidden'>
						<h3 className='text-xl font-bold mb-6 text-yellow-400'>
							{editingId ? 'Edit Tournament Deck' : 'Assemble Tournament Deck'}
						</h3>

						<div className='flex gap-4 mb-6 items-end'>
							<div className='flex-1'>
								<label className='block text-sm text-slate-400 mb-1'>Deck Name</label>
								<input
									value={deckName}
									onChange={e => setDeckName(e.target.value)}
									className='w-full bg-slate-800 border-slate-700 rounded p-2 text-white'
									placeholder='e.g. Regionals 2026'
								/>
							</div>
							<div className='bg-slate-800 p-1 rounded-lg flex gap-1 h-10.5'>
								<button
									onClick={() => handleBuildCountChange(3)}
									className={`px-4 rounded font-bold transition-all ${buildCount === 3 ? 'bg-yellow-600 text-black' : 'text-slate-400 hover:text-white'}`}>
									3 Beys
								</button>
								<button
									onClick={() => handleBuildCountChange(4)}
									className={`px-4 rounded font-bold transition-all ${buildCount === 4 ? 'bg-yellow-600 text-black' : 'text-slate-400 hover:text-white'}`}>
									4 Beys
								</button>
							</div>
						</div>

						<div className='grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4 mb-8'>
							{currentBuilds.map((build, idx) => (
								<div key={idx} className='bg-slate-800/50 border border-slate-700 p-4 rounded-xl'>
									<div className='text-xs font-bold text-slate-500 mb-2 uppercase'>Beyblade #{idx + 1}</div>
									<div className='space-y-2'>
										<DeckSlot
											label='Blade'
											part={build.blade}
											onClick={() => setActiveSlot({buildIndex: idx, partType: 'BLADE'})}
											onRemove={() => {
												const newBuilds = [...currentBuilds]
												newBuilds[idx] = {...newBuilds[idx], blade: null}
												setCurrentBuilds(newBuilds)
											}}
										/>
										<DeckSlot
											label='Ratchet'
											part={build.ratchet}
											onClick={() => setActiveSlot({buildIndex: idx, partType: 'RATCHET'})}
											onRemove={() => {
												const newBuilds = [...currentBuilds]
												newBuilds[idx] = {...newBuilds[idx], ratchet: null}
												setCurrentBuilds(newBuilds)
											}}
										/>
										<DeckSlot
											label='Bit'
											part={build.bit}
											onClick={() => setActiveSlot({buildIndex: idx, partType: 'BIT'})}
											onRemove={() => {
												const newBuilds = [...currentBuilds]
												newBuilds[idx] = {...newBuilds[idx], bit: null}
												setCurrentBuilds(newBuilds)
											}}
										/>
										{build.blade?.isCX && (
											<>
												<DeckSlot
													label='Assist'
													part={build.assistBlade}
													onClick={() => setActiveSlot({buildIndex: idx, partType: 'ASSIST_BLADE'})}
													onRemove={() => {
														const newBuilds = [...currentBuilds]
														newBuilds[idx] = {...newBuilds[idx], assistBlade: null}
														setCurrentBuilds(newBuilds)
													}}
													isExtra
												/>
												<DeckSlot
													label='Lock'
													part={build.lockChip}
													onClick={() => setActiveSlot({buildIndex: idx, partType: 'LOCK_CHIP'})}
													onRemove={() => {
														const newBuilds = [...currentBuilds]
														newBuilds[idx] = {...newBuilds[idx], lockChip: null}
														setCurrentBuilds(newBuilds)
													}}
													isExtra
													color='text-yellow-400'
													bg='bg-yellow-900/10 hover:bg-yellow-900/20 border-yellow-500/20'
												/>
											</>
										)}
									</div>
								</div>
							))}
						</div>

						<div className='flex justify-end gap-3'>
							<button
								onClick={() => {
									setIsCreating(false)
									setEditingId(null)
									setDeckName('')
									setCurrentBuilds([{}, {}, {}])
									setBuildCount(3)
								}}
								className='px-4 py-2 text-slate-400'>
								Cancel
							</button>
							<button
								onClick={handleSave}
								className='bg-yellow-600 hover:bg-yellow-500 text-black font-bold px-6 py-2 rounded'>
								{editingId ? 'Update Deck' : 'Save Deck'}
							</button>
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			<div className='space-y-4'>
				{decks.map(deck => (
					<div key={deck.id} className='bg-slate-900 border border-slate-800 rounded-xl p-6 relative group'>
						<div className='absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity'>
							<button onClick={() => startEdit(deck)} className='text-slate-600 hover:text-blue-400 transition-colors'>
								<Edit2 size={18} />
							</button>
							<button
								onClick={() => handleDelete(deck.id)}
								className='text-slate-600 hover:text-red-400 transition-colors'>
								<Trash size={18} />
							</button>
						</div>
						<h4 className='text-xl font-bold text-white mb-4'>
							{deck.name} <span className='text-sm font-normal text-slate-500'>({deck.builds.length} Beys)</span>
						</h4>

						<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
							{deck.builds.map((build, i) => {
								const deckUsage = calculateDeckUsage(deck.builds)
								const status = getBuildStatus(build, deckUsage)
								return (
									<div
										key={build.id}
										className={`p-3 rounded border text-sm transition-all ${
											status.isIncomplete
												? 'bg-red-950/30 border-red-500/50'
												: status.hasLowStock
													? 'bg-orange-950/30 border-orange-500/50'
													: 'bg-slate-800 border-slate-700'
										}`}
										title={status.messages.length > 0 ? status.messages.join(', ') : undefined}>
										<div className='font-bold text-slate-400 mb-2'>#{i + 1}</div>
										<div className='grid grid-cols-2 gap-x-2 gap-y-1 text-xs mb-2'>
											<span className='text-slate-500'>B:</span>
											<span
												className={
													!build.blade
														? 'text-red-400 italic'
														: build.blade.quantity < (deckUsage.get(build.blade.id) || 1) || build.blade.quantity <= 0
															? 'text-orange-400'
															: 'text-white truncate'
												}>
												{build.blade?.name || 'Missing'}
											</span>
											<span className='text-slate-500'>R:</span>
											<span
												className={
													!build.ratchet
														? 'text-red-400 italic'
														: build.ratchet.quantity < (deckUsage.get(build.ratchet.id) || 1) ||
															  build.ratchet.quantity <= 0
															? 'text-orange-400'
															: 'text-white truncate'
												}>
												{build.ratchet?.name || 'Missing'}
											</span>
											<span className='text-slate-500'>B:</span>
											<span
												className={
													!build.bit
														? 'text-red-400 italic'
														: build.bit.quantity < (deckUsage.get(build.bit.id) || 1) || build.bit.quantity <= 0
															? 'text-orange-400'
															: 'text-white truncate'
												}>
												{build.bit?.name || 'Missing'}
											</span>
											{build.assistBlade && (
												<>
													<span className='text-purple-500'>A:</span>
													<span
														className={
															build.assistBlade.quantity < (deckUsage.get(build.assistBlade.id) || 1) ||
															build.assistBlade.quantity <= 0
																? 'text-orange-400 truncate'
																: 'text-purple-200 truncate'
														}>
														{build.assistBlade.name}
													</span>
												</>
											)}
											{build.lockChip && (
												<>
													<span className='text-yellow-500'>L:</span>
													<span
														className={
															build.lockChip.quantity < (deckUsage.get(build.lockChip.id) || 1) ||
															build.lockChip.quantity <= 0
																? 'text-orange-400 truncate'
																: 'text-yellow-200 truncate'
														}>
														{build.lockChip.name}
													</span>
												</>
											)}
										</div>
										{!status.isValid && (
											<div
												className={`text-[10px] p-1 rounded ${
													status.isIncomplete ? 'bg-red-900/40 text-red-300' : 'bg-orange-900/40 text-orange-300'
												}`}>
												{status.messages.join(', ')}
											</div>
										)}
									</div>
								)
							})}
						</div>
					</div>
				))}
				{decks.length === 0 && !isCreating && (
					<div className='text-center py-20 text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl'>
						No decks created. Get ready for the tournament!
					</div>
				)}
			</div>

			{activeSlot && (
				<PartPicker
					type={activeSlot.partType}
					parts={originalParts}
					search=''
					onSelect={handleSelectPart}
					onClose={() => setActiveSlot(null)}
					getAvailableCount={getAvailableCount}
				/>
			)}
		</div>
	)
}

function DeckSlot({
	label,
	part,
	onClick,
	onRemove,
	isExtra,
	color,
	bg,
}: {
	label: string
	part?: {name: string} | null
	onClick: () => void
	onRemove?: () => void
	isExtra?: boolean
	color?: string
	bg?: string
}) {
	const defaultBg = isExtra
		? 'bg-purple-900/10 hover:bg-purple-900/20 border border-purple-500/20'
		: 'bg-black/20 hover:bg-black/40 border border-slate-700/50'

	const defaultColor = isExtra ? 'text-purple-400' : 'text-slate-500'

	return (
		<div className='relative'>
			<button
				onClick={onClick}
				className={`w-full text-left flex items-center justify-between p-2 rounded 
                ${bg || defaultBg}
            `}>
				<span className={`text-xs font-bold w-12 ${color || defaultColor}`}>{label}</span>
				<span className={`truncate flex-1 font-medium ${part ? 'text-white' : 'text-slate-600'}`}>
					{part ? part.name : 'Select...'}
				</span>
			</button>
			{part && onRemove && (
				<button
					onClick={e => {
						e.stopPropagation()
						onRemove()
					}}
					className='absolute -top-2 -right-2 bg-red-600 hover:bg-red-500 text-white rounded-full p-1 shadow-lg transition-colors'>
					<X size={14} />
				</button>
			)}
		</div>
	)
}
