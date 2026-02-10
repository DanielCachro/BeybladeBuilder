'use client'

import {useState} from 'react'
import {motion, AnimatePresence} from 'framer-motion'
import {Trash, Trophy, Swords, Edit2, X} from 'lucide-react'
import {PartWithUsage, saveDeck, updateDeck, deleteDeck} from '../actions'
import PartPicker from './PartPicker'
import PartTile from './PartTile'
import {BuildStatusAlert, BuildStatusOverlay} from './BuildStatus'
import AlertDialog, {AlertType} from './AlertDialog'
import {calculateBuildStats} from '../utils/stats'
import StatsDisplay from './StatsDisplay'

type DeckWithRelations = Awaited<ReturnType<typeof import('../actions').getDecks>>[number]

// Helper to check if a ratchet has an integrated bit (robust check)
function isRatchetIntegrated(ratchet: {hasIntegratedBit: boolean; name: string} | null | undefined) {
	if (!ratchet) return false
	return ratchet.hasIntegratedBit || ratchet.name.includes('Operate') || ratchet.name.includes('Turbo')
}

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

	// Check if ratchet has integrated bit (either via DB flag or naming fallback)
	const isIntegrated = isRatchetIntegrated(build.ratchet)

	if (!isIntegrated) {
		checkStock(build.bit, 'Bit')
	}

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
	const [alertState, setAlertState] = useState<{
		isOpen: boolean
		title: string
		message: string
		type: AlertType
		onConfirm?: () => void
	}>({
		isOpen: false,
		title: '',
		message: '',
		type: 'info',
	})

	const showAlert = (title: string, message: string, type: AlertType = 'info') => {
		setAlertState({isOpen: true, title, message, type})
	}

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

		// Uniqueness Check before selecting
		// Check if this part (ID) is already used in ANY OTHER build slot (not the current one we are editing)
		if (part.type !== 'LOCK_CHIP') {
			const isUsedInOtherBuild = currentBuilds.some((build, idx) => {
				if (idx === buildIndex) return false // Skip current build being edited
				return (
					build.blade?.id === part.id ||
					build.ratchet?.id === part.id ||
					build.bit?.id === part.id ||
					build.assistBlade?.id === part.id
				)
			})

			if (isUsedInOtherBuild) {
				showAlert(
					'Part Already Used',
					'This part is already used in another Beyblade in this deck. Tournament decks must have unique parts (except Lock Chips).',
					'error',
				)
				return
			}
		}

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
			if (part.hasIntegratedBit) {
				currentBuild.bit = null
			}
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
		let usedInOtherSlots = 0

		currentBuilds.forEach((b, idx) => {
			let usedInBuild = 0
			if (b.blade?.id === part.id) usedInBuild++
			if (b.ratchet?.id === part.id) usedInBuild++
			if (b.bit?.id === part.id) usedInBuild++
			if (b.assistBlade?.id === part.id) usedInBuild++
			if (b.lockChip?.id === part.id) usedInBuild++

			usedInDeck += usedInBuild

			// Track if used in a DIFFERENT beyblade slot
			if (activeSlot && activeSlot.buildIndex !== idx && usedInBuild > 0) {
				usedInOtherSlots++
			}
		})

		// Uniqueness Rule: In Tournament Decks, parts (except Lock Chips) cannot be repeated across beys.
		if (part.type !== 'LOCK_CHIP' && usedInOtherSlots > 0) {
			return 0
		}

		return part.quantity - usedInDeck
	}

	const handleSave = async () => {
		// Validate name
		if (!deckName) {
			showAlert('Missing Name', 'Deck name is required', 'error')
			return
		}

		// Validate Uniqueness (Final Check)
		const usedPartIds = new Set<string>()
		for (let i = 0; i < currentBuilds.length; i++) {
			const b = currentBuilds[i]
			const partsToCheck = [
				{p: b.blade, type: 'Blade'},
				{p: b.ratchet, type: 'Ratchet'},
				{p: b.bit, type: 'Bit'},
				{p: b.assistBlade, type: 'Assist Blade'},
			]

			for (const {p, type} of partsToCheck) {
				if (p) {
					if (usedPartIds.has(p.id)) {
						showAlert(
							'Duplicate Part Detected',
							`${p.name} (${type}) is used multiple times. Tournament decks must have unique parts (except Lock Chips).`,
							'error',
						)
						return
					}
					usedPartIds.add(p.id)
				}
			}
		}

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
		setAlertState({
			isOpen: true,
			title: 'Delete Deck',
			message: 'Are you sure you want to delete this tournament deck?',
			type: 'confirm',
			onConfirm: async () => await deleteDeck(id),
		})
	}

	// Filter parts to only originals for the picker
	const originalParts = parts.filter(p => !p.isFake)

	return (
		<div className='space-y-8'>
			<AlertDialog
				isOpen={alertState.isOpen}
				onClose={() => setAlertState(prev => ({...prev, isOpen: false}))}
				title={alertState.title}
				message={alertState.message}
				type={alertState.type}
				onConfirm={alertState.onConfirm}
			/>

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
							{/* Debug Stats: To be removed */}
							{currentBuilds[0].blade && (
								<div className='hidden'>Debug Blade Stats: {currentBuilds[0].blade.stats}</div>
							)}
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
										<div
											className={`transition-all duration-300 ${
												isRatchetIntegrated(build.ratchet) ? 'opacity-30 grayscale cursor-not-allowed' : 'opacity-100'
											}`}>
											<DeckSlot
												label='Bit'
												part={build.bit}
												onClick={() =>
													!isRatchetIntegrated(build.ratchet) && setActiveSlot({buildIndex: idx, partType: 'BIT'})
												}
												onRemove={() => {
													const newBuilds = [...currentBuilds]
													newBuilds[idx] = {...newBuilds[idx], bit: null}
													setCurrentBuilds(newBuilds)
												}}
												placeholder={isRatchetIntegrated(build.ratchet) ? 'Integrated with Ratchet' : undefined}
											/>
										</div>
										<div
											title={!build.blade?.isCX ? 'Requires CX Blade' : undefined}
											className={`space-y-2 transition-all duration-300 ${
												build.blade?.isCX ? 'opacity-100' : 'opacity-30 grayscale cursor-not-allowed'
											}`}>
											<DeckSlot
												label='Assist'
												part={build.assistBlade}
												onClick={() => build.blade?.isCX && setActiveSlot({buildIndex: idx, partType: 'ASSIST_BLADE'})}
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
												onClick={() => build.blade?.isCX && setActiveSlot({buildIndex: idx, partType: 'LOCK_CHIP'})}
												onRemove={() => {
													const newBuilds = [...currentBuilds]
													newBuilds[idx] = {...newBuilds[idx], lockChip: null}
													setCurrentBuilds(newBuilds)
												}}
												isExtra
											/>
										</div>
									</div>
									<div className='mt-3 pt-3 border-t border-slate-700/50'>
										<StatsDisplay stats={calculateBuildStats(build)} compact />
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
										className={`p-3 rounded border text-sm transition-all relative ${
											status.isIncomplete
												? 'bg-red-950/30 border-red-500/50'
												: status.hasLowStock
													? 'bg-orange-950/30 border-orange-500/50'
													: 'bg-slate-800 border-slate-700'
										}`}
										title={status.messages.length > 0 ? status.messages.join(', ') : undefined}>
										<BuildStatusOverlay status={status} rounded='rounded' />
										<div className='font-bold text-slate-400 mb-2 relative z-10'>#{i + 1}</div>

										<div className='grid grid-cols-3 gap-2 mb-2 relative z-10'>
											<PartTile label='Blade' part={build.blade} usageMap={deckUsage} />
											<PartTile label='Ratchet' part={build.ratchet} usageMap={deckUsage} />
											<PartTile
												label='Bit'
												part={build.bit}
												usageMap={deckUsage}
												placeholder={isRatchetIntegrated(build.ratchet) ? 'Integrated' : undefined}
											/>
										</div>
										{(build.assistBlade || build.lockChip) && (
											<div className='grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-700/50'>
												{build.assistBlade && (
													<PartTile label='Assist' part={build.assistBlade} usageMap={deckUsage} isExtra />
												)}
												{build.lockChip && (
													<PartTile label='Lock Chip' part={build.lockChip} usageMap={deckUsage} isExtra />
												)}
											</div>
										)}

										<div className='mt-2 pt-2 border-t border-slate-700/50 relative z-10'>
											<StatsDisplay stats={calculateBuildStats(build)} compact />
										</div>

										<div className='relative z-10'>
											<BuildStatusAlert status={status} />
										</div>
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
					allowFakes={false}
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
	color,
	bg,
	placeholder,
}: {
	label: string
	part?: {name: string; image?: string | null} | null
	onClick: () => void
	onRemove?: () => void
	isExtra?: boolean
	color?: string
	bg?: string
	placeholder?: string
}) {
	const defaultBg = 'bg-black/20 hover:bg-black/40 border border-slate-700/50'

	const defaultColor = 'text-slate-500'

	return (
		<div className='relative'>
			<button
				onClick={onClick}
				className={`w-full text-left flex items-center gap-4 p-2 rounded 
                ${bg || defaultBg}
            `}>
				<span className={`text-xs font-bold w-10 shrink-0 ${color || defaultColor}`}>{label}</span>
				{part?.image ? (
					<div className='w-8 h-8 shrink-0 relative bg-slate-900/50 rounded p-0.5'>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={part.image} alt={part.name} className='w-full h-full object-contain' />
					</div>
				) : (
					<div className='w-8 h-8 shrink-0' />
				)}
				<span className={`truncate flex-1 font-medium ${part ? 'text-white' : 'text-slate-600'}`}>
					{part ? part.name : placeholder || 'Select...'}
				</span>
			</button>
			{part && onRemove && (
				<button
					onClick={e => {
						e.stopPropagation()
						onRemove()
					}}
					className='absolute -top-2 -right-2 bg-red-600 hover:bg-red-500 text-white rounded-full p-1 shadow-lg transition-colors z-10'>
					<X size={14} />
				</button>
			)}
		</div>
	)
}
