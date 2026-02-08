'use client'

import {useState, useRef, useEffect} from 'react'
import Image from 'next/image'
import {motion} from 'framer-motion'
import {Plus, Minus, AlertCircle} from 'lucide-react'
import {updatePart, updateFakeStock, PartWithUsage} from '../actions'
import SearchBar from './SearchBar'
import {parseStats} from '../utils/stats'

// Helper to group genuine and fake parts together
type GroupedPart = {
	original: PartWithUsage
	fake?: PartWithUsage
}

export default function Inventory({parts}: {parts: PartWithUsage[]}) {
	// Group logic: Start with all Genuine parts.
	// Then attach Fakes to them if they exist.
	// If a Fake exists without a Genuine counterpart (unlikely in this seeded data, but possible), we might miss it if we only map Genuine.
	// But since we are primarily driving from seeded Data, assuming Genuine exists is safe for now.

	// Better strategy:
	const genuine = parts.filter(p => !p.isFake)
	const fakesMap = new Map(parts.filter(p => p.isFake).map(p => [`${p.name}-${p.type}`, p]))

	// Create combined list
	const combined: GroupedPart[] = genuine.map(g => ({
		original: g,
		fake: fakesMap.get(`${g.name}-${g.type}`),
	}))

	return (
		<div className='space-y-8'>
			<div className='flex justify-between items-center'>
				<h2 className='text-3xl font-bold text-white'>Inventory</h2>
			</div>

			<InventorySection parts={combined} />
		</div>
	)
}

function InventorySection({parts}: {parts: GroupedPart[]}) {
	const [search, setSearch] = useState('')

	if (parts.length === 0) return null

	const filteredParts = parts.filter(p => p.original.name.toLowerCase().includes(search.toLowerCase()))
	const sortByName = (a: GroupedPart, b: GroupedPart) => a.original.name.localeCompare(b.original.name)

	const grouped = {
		BLADE: filteredParts.filter(p => p.original.type === 'BLADE').sort(sortByName),
		ASSIST_BLADE: filteredParts.filter(p => p.original.type === 'ASSIST_BLADE').sort(sortByName),
		RATCHET: filteredParts.filter(p => p.original.type === 'RATCHET').sort(sortByName),
		BIT: filteredParts.filter(p => p.original.type === 'BIT').sort(sortByName),
		LOCK_CHIP: filteredParts.filter(p => p.original.type === 'LOCK_CHIP').sort(sortByName),
	}

	const validGroups = Object.entries(grouped).filter(([, items]) => items.length > 0)

	return (
		<div className='bg-slate-900/50 border border-slate-800 p-6 rounded-2xl'>
			<div className='mb-6 max-w-md'>
				<SearchBar value={search} onChange={setSearch} />
			</div>
			<div className='space-y-8'>
				{validGroups.length > 0 ? (
					validGroups.map(([type, items], index) => (
						<div key={type}>
							<h4 className='text-sm font-bold text-slate-500 uppercase tracking-wider mb-3'>
								{type.replace('_', ' ')}S <span className='text-xs opacity-50'>({items.length})</span>
							</h4>
							<LazyInventoryGroup items={items} startVisible={index === 0} />
						</div>
					))
				) : (
					<div className='text-center py-10 text-slate-500'>No parts found matching &ldquo;{search}&rdquo;</div>
				)}
			</div>
		</div>
	)
}

function LazyInventoryGroup({items, startVisible = false}: {items: GroupedPart[]; startVisible?: boolean}) {
	const [visibleCount, setVisibleCount] = useState(startVisible ? 20 : 0)
	const observerTarget = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const observer = new IntersectionObserver(
			entries => {
				if (entries[0].isIntersecting) {
					setVisibleCount(prev => Math.min(prev + 20, items.length))
				}
			},
			{threshold: 0.1, rootMargin: '100px'},
		)

		if (observerTarget.current) {
			observer.observe(observerTarget.current)
		}

		return () => observer.disconnect()
	}, [items.length])

	const visibleItems = items.slice(0, visibleCount)

	return (
		<>
			<div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4'>
				{visibleItems.map(item => (
					<PartCard key={item.original.id} item={item} />
				))}
			</div>
			{visibleCount < items.length && (
				<div ref={observerTarget} className='h-20 w-full flex justify-center items-center'>
					<div className='animate-pulse text-slate-600 text-xs'>Loading more parts...</div>
				</div>
			)}
		</>
	)
}

function PartCard({item}: {item: GroupedPart}) {
	const {original, fake} = item

	const [qtyReal, setQtyReal] = useState(original.quantity)
	const [qtyFake, setQtyFake] = useState(fake?.quantity || 0)

	const [isUpdatingReal, setIsUpdatingReal] = useState(false)
	const [isUpdatingFake, setIsUpdatingFake] = useState(false)

	const updateReal = async (newQty: number) => {
		if (newQty < 0) return
		setQtyReal(newQty)
		setIsUpdatingReal(true)
		await updatePart(original.id, {quantity: newQty})
		setIsUpdatingReal(false)
	}

	const updateFake = async (newQty: number) => {
		if (newQty < 0) return
		setQtyFake(newQty)
		setIsUpdatingFake(true)
		await updateFakeStock(original.id, newQty)
		setIsUpdatingFake(false)
	}

	const totalOwned = qtyReal + qtyFake
	const isActive = totalOwned > 0

	const isRealShort = original.usedInFreeBuilds > qtyReal
	const isFakeShort = (fake?.usedInFreeBuilds || 0) > qtyFake
	const isAnyShort = isRealShort || isFakeShort

	// Parse Stats
	const stats = parseStats(original.stats)

	const renderMiniStat = (label: string, value?: number) => {
		if (value === undefined) return null
		return (
			<div className='flex flex-col items-center bg-slate-950/40 rounded p-1 min-w-8'>
				<span className='text-[8px] text-slate-500 font-bold uppercase'>{label}</span>
				<span className='text-[10px] text-slate-300 font-mono leading-none'>{value}</span>
			</div>
		)
	}

	return (
		<motion.div
			layout
			initial={{opacity: 0, scale: 0.9}}
			animate={{opacity: 1, scale: 1}}
			className={`p-4 rounded-xl border relative group transition-all duration-200 
                ${
									isAnyShort
										? 'bg-red-950/20 border-red-500/50'
										: isActive
											? 'bg-slate-800 border-slate-700 hover:border-blue-500/50'
											: 'bg-slate-900/50 border-slate-800 opacity-60 hover:opacity-100 hover:bg-slate-800'
								}`}>
			{isAnyShort && (
				<div className='absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 shadow-lg z-10'>
					<AlertCircle size={14} />
				</div>
			)}
			{/* Image */}
			{original.image && (
				<div className='mb-3 h-24 w-full flex items-center justify-center bg-slate-950/30 rounded-lg overflow-hidden relative'>
					<Image
						src={original.image}
						alt={original.name}
						fill
						sizes='(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw'
						className='object-contain p-2'
					/>
					{original.isCX && (
						<span className='absolute top-1 right-1 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-purple-900 text-purple-100 border border-purple-500 z-10'>
							CX
						</span>
					)}
				</div>
			)}
			<div className='mb-2'>
				<div className='text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5'>
					{original.type.replace('_', ' ')}
				</div>
				<h4 className='font-bold text-sm text-white truncate text-ellipsis' title={original.name}>
					{original.name}
				</h4>
			</div>

			{/* Stats Grid */}
			<div className='grid grid-cols-4 gap-1 mb-3'>
				{renderMiniStat('ATK', stats.ATK)}
				{renderMiniStat('DEF', stats.DEF)}
				{renderMiniStat('STM', stats.STM)}
				{renderMiniStat('WGT', stats.Waga)}
				{stats.DASH !== undefined && renderMiniStat('DSH', stats.DASH)}
				{stats['B-RES'] !== undefined && renderMiniStat('RES', stats['B-RES'])}
			</div>

			{/* Controls Container */}
			<div className='space-y-2 mt-3'>
				{/* Genuine Controls */}
				<div className='flex items-center justify-between gap-4'>
					<span className={`text-[10px] font-bold w-16 ${isRealShort ? 'text-red-500' : 'text-blue-300'}`}>
						ORIGINAL
					</span>
					<div className='flex items-center bg-slate-950/50 rounded border border-slate-800 flex-1 justify-between'>
						<button
							onClick={() => updateReal(qtyReal - 1)}
							disabled={qtyReal <= 0}
							className='p-1 text-slate-400 hover:text-white disabled:opacity-20 cursor-pointer'>
							<Minus size={12} />
						</button>
						<span className={`text-xs font-bold ${qtyReal > 0 ? 'text-white' : 'text-slate-600'}`}>{qtyReal}</span>
						<button
							onClick={() => updateReal(qtyReal + 1)}
							className='p-1 text-slate-400 hover:text-white cursor-pointer'>
							<Plus size={12} />
						</button>
					</div>
				</div>

				{/* Fake Controls */}
				<div className='flex items-center justify-between gap-4'>
					<span className={`text-[10px] font-bold w-16 ${isFakeShort ? 'text-red-500 animate-pulse' : 'text-red-300'}`}>
						COUNTERFEIT
					</span>
					<div className='flex items-center bg-slate-950/50 rounded border border-slate-800 flex-1 justify-between'>
						<button
							onClick={() => updateFake(qtyFake - 1)}
							disabled={qtyFake <= 0}
							className='p-1 text-slate-400 hover:text-white disabled:opacity-20 cursor-pointer'>
							<Minus size={12} />
						</button>
						<span className={`text-xs font-bold ${qtyFake > 0 ? 'text-white' : 'text-slate-600'}`}>{qtyFake}</span>
						<button
							onClick={() => updateFake(qtyFake + 1)}
							className='p-1 text-slate-400 hover:text-white cursor-pointer'>
							<Plus size={12} />
						</button>
					</div>
				</div>
			</div>
			<div className='flex justify-between items-center mt-2 h-3'>
				<div className='text-[10px] text-slate-400'>
					Used: {original.usedInFreeBuilds}
					{(fake?.usedInFreeBuilds || 0) > 0 && ` + ${fake?.usedInFreeBuilds} counterfeit`}
				</div>
				{(isUpdatingReal || isUpdatingFake) && <div className='text-[10px] text-blue-500 animate-pulse'>...</div>}
			</div>
		</motion.div>
	)
}
