'use client'

import {useState} from 'react'
import {motion, AnimatePresence} from 'framer-motion'
import {Plus, X, Trash, Edit2, Shield, Hexagon, Circle} from 'lucide-react'
import {PartWithUsage, createFreeBuild, deleteFreeBuild} from '../actions'
import PartPicker from './PartPicker'
import PartTile from './PartTile'
import {BuildStatusAlert, BuildStatusOverlay} from './BuildStatus'
import AlertDialog, {AlertType} from './AlertDialog'
import {calculateBuildStats} from '../utils/stats'
import StatsDisplay from './StatsDisplay'

type FreeBuildWithRelations = Awaited<ReturnType<typeof import('../actions').getFreeBuilds>>[number]

// Helper to check if a ratchet has an integrated bit (robust check)
function isRatchetIntegrated(ratchet: {hasIntegratedBit: boolean; name: string} | null | undefined) {
	if (!ratchet) return false
	return ratchet.hasIntegratedBit || ratchet.name.includes('Operate') || ratchet.name.includes('Turbo')
}

// Helper to check if build is complete and has valid quantities
function getBuildStatus(build: FreeBuildWithRelations, usageMap?: Map<string, number>) {
	const missingParts: string[] = []
	const lowStockParts: string[] = []

	const checkStock = (part: {id: string; name: string; quantity: number} | null | undefined, type: string) => {
		if (!part) {
			missingParts.push(type)
			return
		}

		// Calculate total used across all builds
		const usedAll = usageMap ? usageMap.get(part.id) || 0 : 1

		if (part.quantity < usedAll || part.quantity <= 0) {
			lowStockParts.push(`${type} (${part.quantity} owned, ${usedAll} used in total)`)
		}
	}

	checkStock(build.blade, 'Blade')
	checkStock(build.ratchet, 'Ratchet')

	// Check if ratchet has integrated bit (either via DB flag or naming fallback)
	const isIntegrated = isRatchetIntegrated(build.ratchet)

	if (!isIntegrated) {
		checkStock(build.bit, 'Bit')
	}

	if (build.blade?.isCX && !build.assistBlade) missingParts.push('Assist Blade (required for CX)')
	if (build.blade?.isCX && !build.lockChip) missingParts.push('Lock Chip (required for CX)')

	if (build.assistBlade) {
		const usedAll = usageMap ? usageMap.get(build.assistBlade.id) || 0 : 1
		if (build.assistBlade.quantity < usedAll || build.assistBlade.quantity <= 0) {
			lowStockParts.push(`Assist (${build.assistBlade.quantity} owned, ${usedAll} used in total)`)
		}
	}

	if (build.lockChip) {
		const usedAll = usageMap ? usageMap.get(build.lockChip.id) || 0 : 1
		if (build.lockChip.quantity < usedAll || build.lockChip.quantity <= 0) {
			lowStockParts.push(`Lock Chip (${build.lockChip.quantity} owned, ${usedAll} used in total)`)
		}
	}

	return {
		isValid: missingParts.length === 0 && lowStockParts.length === 0,
		isIncomplete: missingParts.length > 0,
		hasLowStock: lowStockParts.length > 0,
		messages: [...missingParts, ...lowStockParts],
	}
}

function calculateGlobalUsage(builds: FreeBuildWithRelations[]) {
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

export default function FreeBuilder({parts, builds}: {parts: PartWithUsage[]; builds: FreeBuildWithRelations[]}) {
	const [isCreating, setIsCreating] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [newBuild, setNewBuild] = useState<{
		name: string
		blade?: PartWithUsage | null
		ratchet?: PartWithUsage | null
		bit?: PartWithUsage | null
		assistBlade?: PartWithUsage | null
		lockChip?: PartWithUsage | null
	}>({name: ''})

	const globalUsage = calculateGlobalUsage(builds)

	const [pickingSlot, setPickingSlot] = useState<string | null>(null) // 'BLADE', 'RATCHET', etc.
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

	const startEdit = (build: FreeBuildWithRelations) => {
		setEditingId(build.id)
		setNewBuild({
			name: build.name,
			blade: build.blade as PartWithUsage | null,
			ratchet: build.ratchet as PartWithUsage | null,
			bit: build.bit as PartWithUsage | null,
			assistBlade: build.assistBlade as PartWithUsage | null,
			lockChip: build.lockChip as PartWithUsage | null,
		})
	}

	const handleSelectPart = (part: PartWithUsage) => {
		if (!pickingSlot) return

		// Logic for CX
		if (pickingSlot === 'BLADE') {
			// If switching from CX to non-CX, clear Assist Blade and LockChip
			if (!part.isCX) {
				if (newBuild.assistBlade || newBuild.lockChip) {
					setNewBuild(prev => ({...prev, blade: part, assistBlade: null, lockChip: null}))
				} else {
					setNewBuild(prev => ({...prev, blade: part}))
				}
			} else {
				// CX blade selected
				setNewBuild(prev => ({...prev, blade: part}))
			}
		} else if (pickingSlot === 'RATCHET') {
			setNewBuild(prev => ({
				...prev,
				ratchet: part,
				bit: part.hasIntegratedBit ? null : prev.bit,
			}))
		} else if (pickingSlot === 'BIT') setNewBuild(prev => ({...prev, bit: part}))
		else if (pickingSlot === 'ASSIST_BLADE') setNewBuild(prev => ({...prev, assistBlade: part}))
		else if (pickingSlot === 'LOCK_CHIP') setNewBuild(prev => ({...prev, lockChip: part}))

		setPickingSlot(null)
	}

	const handleSave = async () => {
		if (!newBuild.name) return

		if (editingId) {
			// Edit existing build
			const {updateFreeBuild} = await import('../actions')
			await updateFreeBuild(editingId, {
				name: newBuild.name,
				bladeId: newBuild.blade?.id || null,
				ratchetId: newBuild.ratchet?.id || null,
				bitId: newBuild.bit?.id || null,
				assistBladeId: newBuild.assistBlade?.id || null,
				lockChipId: newBuild.lockChip?.id || null,
			})
			setEditingId(null)
		} else {
			// Create new build
			await createFreeBuild({
				name: newBuild.name,
				bladeId: newBuild.blade?.id,
				ratchetId: newBuild.ratchet?.id,
				bitId: newBuild.bit?.id,
				assistBladeId: newBuild.assistBlade?.id,
				lockChipId: newBuild.lockChip?.id,
			})
		}

		setIsCreating(false)
		setNewBuild({name: ''})
	}

	const handleDelete = async (id: string) => {
		setAlertState({
			isOpen: true,
			title: 'Delete Build',
			message: 'Are you sure you want to delete this build?',
			type: 'confirm',
			onConfirm: async () => await deleteFreeBuild(id),
		})
	}

	const canAddAssist = newBuild.blade?.isCX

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
				<h2 className='text-3xl font-bold text-white'>Free Builder</h2>
				<button
					onClick={() => setIsCreating(true)}
					className='bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors cursor-pointer'>
					<Plus size={20} /> Create New Bey
				</button>
			</div>

			<AnimatePresence>
				{(isCreating || editingId) && (
					<motion.div
						initial={{opacity: 0, y: -20}}
						animate={{opacity: 1, y: 0}}
						exit={{opacity: 0, y: -20}}
						className='bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl relative'>
						<button
							onClick={() => {
								setIsCreating(false)
								setEditingId(null)
								setNewBuild({name: ''})
							}}
							className='absolute top-4 right-4 text-slate-500 hover:text-white'>
							<X />
						</button>
						<h3 className='text-xl font-bold mb-6 text-blue-400'>
							{editingId ? 'Edit Beyblade' : 'Assemble Beyblade'}
						</h3>

						<div className='mb-6'>
							<label className='block text-sm text-slate-400 mb-1'>Beyblade Name</label>
							<input
								value={newBuild.name}
								onChange={e => setNewBuild({...newBuild, name: e.target.value})}
								className='w-full bg-slate-800 border-slate-700 rounded p-2 text-white'
								placeholder='Name your combo...'
							/>
						</div>

						<div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-8'>
							{/* Blade Slot */}
							<BuildSlot
								label='Blade'
								part={newBuild.blade}
								icon={<Shield size={20} />}
								onClick={() => setPickingSlot('BLADE')}
								onRemove={() => setNewBuild(prev => ({...prev, blade: null}))}
								color='text-red-400'
							/>
							{/* Ratchet Slot */}
							<BuildSlot
								label='Ratchet'
								part={newBuild.ratchet}
								icon={<Hexagon size={20} />}
								onClick={() => setPickingSlot('RATCHET')}
								onRemove={() => setNewBuild(prev => ({...prev, ratchet: null}))}
								color='text-blue-400'
							/>
							{/* Bit Slot */}
							<div
								className={`transition-opacity ${isRatchetIntegrated(newBuild.ratchet) ? 'opacity-30 grayscale' : 'opacity-100'}`}>
								<BuildSlot
									label='Bit'
									part={newBuild.bit}
									icon={<Circle size={20} />}
									onClick={() => !isRatchetIntegrated(newBuild.ratchet) && setPickingSlot('BIT')}
									onRemove={() => setNewBuild(prev => ({...prev, bit: null}))}
									color='text-green-400'
									isEmpty={isRatchetIntegrated(newBuild.ratchet)}
								/>
								{isRatchetIntegrated(newBuild.ratchet) && (
									<div className='text-xs text-center text-slate-500 mt-1'>Integrated with Ratchet</div>
								)}
							</div>
							{/* Assist Slot */}
							<div className={`transition-opacity ${canAddAssist ? 'opacity-100' : 'opacity-30 grayscale'}`}>
								<BuildSlot
									label='Assist Blade'
									part={newBuild.assistBlade}
									icon={<Shield size={16} />} // smaller shield
									onClick={() => canAddAssist && setPickingSlot('ASSIST_BLADE')}
									onRemove={() => setNewBuild(prev => ({...prev, assistBlade: null}))}
									isEmpty={!canAddAssist}
									color='text-purple-400'
								/>
								{!canAddAssist && <div className='text-xs text-center text-slate-500 mt-1'>Requires CX Blade</div>}
							</div>

							{/* Lock Chip Slot */}
							<div className={`transition-opacity ${canAddAssist ? 'opacity-100' : 'opacity-30 grayscale'}`}>
								<BuildSlot
									label='Lock Chip'
									part={newBuild.lockChip}
									icon={<Hexagon size={16} />}
									onClick={() => canAddAssist && setPickingSlot('LOCK_CHIP')}
									onRemove={() => setNewBuild(prev => ({...prev, lockChip: null}))}
									isEmpty={!canAddAssist}
									color='text-yellow-400'
								/>
								{!canAddAssist && <div className='text-xs text-center text-slate-500 mt-1'>Requires CX Blade</div>}
							</div>
						</div>

						{/* Live Stats Preview */}
						<div className='mb-8'>
							<h4 className='text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider'>Projected Stats</h4>
							<StatsDisplay stats={calculateBuildStats(newBuild)} />
						</div>

						<div className='flex justify-end'>
							<button
								onClick={handleSave}
								disabled={!newBuild.name}
								className='bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-500 text-white px-8 py-3 rounded-lg font-bold shadow-lg shadow-green-900/20'>
								{editingId ? 'Update Build' : 'Create Build'}
							</button>
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Existing Builds */}
			<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
				{builds.map(build => {
					const status = getBuildStatus(build, globalUsage)
					return (
						<motion.div
							layout
							key={build.id}
							className={`relative group rounded-2xl p-5 transition-all ${
								status.isIncomplete
									? 'bg-red-950/30 border-2 border-red-500/50'
									: status.hasLowStock
										? 'bg-orange-950/30 border-2 border-orange-500/50'
										: 'bg-slate-800/50 border border-slate-700'
							}`}
							title={status.messages.length > 0 ? status.messages.join(', ') : undefined}>
							<BuildStatusOverlay status={status} />
							<div className='relative z-10'>
								<div className='flex justify-between items-start mb-4'>
									<h4 className='font-bold text-xl text-white'>{build.name}</h4>
									<div className='flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity'>
										<button
											onClick={() => startEdit(build)}
											className='text-slate-500 hover:text-blue-400 cursor-pointer'>
											<Edit2 size={18} />
										</button>
										<button
											onClick={() => handleDelete(build.id)}
											className='text-slate-500 hover:text-red-400 cursor-pointer'>
											<Trash size={18} />
										</button>
									</div>
								</div>

								<div className='grid grid-cols-3 gap-2 mb-2'>
									<PartTile label='Blade' part={build.blade} usageMap={globalUsage} />
									<PartTile label='Ratchet' part={build.ratchet} usageMap={globalUsage} />
									<PartTile
										label='Bit'
										part={build.bit}
										usageMap={globalUsage}
										placeholder={isRatchetIntegrated(build.ratchet) ? 'Integrated' : undefined}
									/>
								</div>
								{(build.assistBlade || build.lockChip) && (
									<div className='grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-700/50'>
										{build.assistBlade && (
											<PartTile label='Assist' part={build.assistBlade} usageMap={globalUsage} isExtra />
										)}
										{build.lockChip && (
											<PartTile label='Lock Chip' part={build.lockChip} usageMap={globalUsage} isExtra />
										)}
									</div>
								)}

								<div className='mt-4 pt-4 border-t border-slate-700/50'>
									<StatsDisplay stats={calculateBuildStats(build)} compact />
								</div>

								{!status.isValid && (
									<div className='relative z-10'>
										<BuildStatusAlert status={status} />
									</div>
								)}
							</div>
						</motion.div>
					)
				})}
				{builds.length === 0 && !isCreating && (
					<div className='col-span-full text-center py-20 text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl'>
						No beys built yet. Start building!
					</div>
				)}
			</div>

			{pickingSlot && (
				<PartPicker
					type={pickingSlot}
					parts={parts}
					search=''
					onSelect={handleSelectPart}
					onClose={() => setPickingSlot(null)}
				/>
			)}
		</div>
	)
}

function BuildSlot({
	label,
	part,
	icon,
	onClick,
	onRemove,
	color,
	isEmpty,
}: {
	label: string
	part?: {
		name: string
		isFake: boolean
		image?: string | null
	} | null
	icon: React.ReactNode
	onClick: () => void
	onRemove?: () => void
	color?: string
	isEmpty?: boolean
}) {
	return (
		<div className='relative'>
			<div
				onClick={isEmpty ? undefined : onClick}
				className={`
        border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer min-h-35 text-center transition-all
        ${part ? 'bg-slate-800 border-slate-600' : 'bg-slate-900/50 border-slate-700 hover:border-slate-500'}
        ${isEmpty ? 'cursor-not-allowed border-none bg-slate-900/20' : ''}
      `}>
				{!part?.image && <div className={`mb-2 ${color}`}>{icon}</div>}
				{part?.image && (
					<div className='mb-2 h-14 flex items-center justify-center relative'>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={part.image} alt={part.name} className='w-full h-full object-contain drop-shadow-lg' />
					</div>
				)}

				<div className='text-xs text-slate-500 uppercase font-bold tracking-wider mb-1'>{label}</div>
				{part ? (
					<>
						<div className='font-bold text-white text-sm line-clamp-2'>{part.name}</div>
						<div
							className={`text-[10px] mt-1 px-1.5 rounded ${part.isFake ? 'bg-red-900/50 text-red-200' : 'bg-blue-900/50 text-blue-200'}`}>
							{part.isFake ? 'COUNTERFEIT' : 'ORIGINAL'}
						</div>
					</>
				) : (
					<div className='text-slate-600 text-sm'>Select</div>
				)}
			</div>
			{part && onRemove && (
				<button
					onClick={e => {
						e.stopPropagation()
						onRemove()
					}}
					className='absolute -top-3 -right-3 bg-red-600 hover:bg-red-500 text-white rounded-full p-1 shadow-lg transition-colors'>
					<X size={16} />
				</button>
			)}
		</div>
	)
}

// PartTile moved to ./PartTile.tsx
