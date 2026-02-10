'use server'

import {prisma} from '@/prisma/client'
import {revalidatePath} from 'next/cache'
import {Prisma} from '@/prisma/generated/prisma/client'
import {createClient} from '@/utils/supabase/server'

async function getCurrentUser() {
	const supabase = await createClient()
	const {
		data: {user},
	} = await supabase.auth.getUser()

	if (!user) return null

	// Ensure user exists in Prisma
	const dbUser = await prisma.user.upsert({
		where: {id: user.id},
		create: {
			id: user.id,
			email: user.email || '',
		},
		update: {
			email: user.email || '',
		},
	})
	return dbUser
}

type PartWithCounts = Prisma.PartGetPayload<{
	include: {
		_count: {
			select: {
				freeBuildBlades: true
				freeBuildRatchets: true
				freeBuildBits: true
				freeBuildAssistBlades: true
				freeBuildLockChips: true
			}
		}
	}
}>

export type PartWithUsage = Omit<PartWithCounts, '_count' | 'createdAt' | 'updatedAt'> & {
	usedInFreeBuilds: number
	usedInDecks: number
	quantity: number
	fakeQuantity: number
	createdAt: string
	updatedAt: string
}

export async function getParts(): Promise<PartWithUsage[]> {
	const user = await getCurrentUser()

	const parts = await prisma.part.findMany({
		include: {
			_count: {
				select: {
					freeBuildBlades: user ? {where: {userId: user.id}} : true,
					freeBuildRatchets: user ? {where: {userId: user.id}} : true,
					freeBuildBits: user ? {where: {userId: user.id}} : true,
					freeBuildAssistBlades: user ? {where: {userId: user.id}} : true,
					freeBuildLockChips: user ? {where: {userId: user.id}} : true,
				},
			},
		},
		orderBy: {createdAt: 'desc'},
	})

	const userPartsMap = new Map<string, {quantity: number; fakeQuantity: number}>()
	const deckUsageMap = new Map<string, number>()

	if (user) {
		const userInventory = await prisma.userPart.findMany({
			where: {userId: user.id},
		})
		userInventory.forEach(up => userPartsMap.set(up.partId, {quantity: up.quantity, fakeQuantity: up.fakeQuantity}))

		// Calculate max usage per part across all decks
		const decks = await prisma.deck.findMany({
			where: {userId: user.id},
			include: {
				builds: true,
			},
		})

		decks.forEach(deck => {
			const deckParts = new Map<string, number>()
			deck.builds.forEach(build => {
				const add = (id: string | null) => {
					if (id) deckParts.set(id, (deckParts.get(id) || 0) + 1)
				}
				add(build.bladeId)
				add(build.ratchetId)
				add(build.bitId)
				add(build.assistBladeId)
				add(build.lockChipId)
			})

			// Update global max usage
			deckParts.forEach((count, partId) => {
				deckUsageMap.set(partId, Math.max(deckUsageMap.get(partId) || 0, count))
			})
		})
	}

	return parts.map(p => {
		const usedFree = user
			? p._count.freeBuildBlades +
				p._count.freeBuildRatchets +
				p._count.freeBuildBits +
				p._count.freeBuildAssistBlades +
				p._count.freeBuildLockChips
			: 0

		const usedDeck = deckUsageMap.get(p.id) || 0

		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const {_count, ...rest} = p

		const counts = userPartsMap.get(p.id) ?? {quantity: 0, fakeQuantity: 0}

		return {
			...rest,
			quantity: counts.quantity,
			fakeQuantity: counts.fakeQuantity,
			createdAt: p.createdAt.toISOString(),
			updatedAt: p.updatedAt.toISOString(),
			usedInFreeBuilds: usedFree,
			usedInDecks: usedDeck,
		}
	})
}

export async function createPart(data: {name: string; type: string; isCX: boolean}) {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const createData: any = {
		name: data.name,
		type: data.type,
		isCX: data.type === 'BLADE' ? data.isCX : undefined,
	}

	await prisma.part.create({data: createData})
	revalidatePath('/')
}

export async function updatePart(
	id: string,
	data: Partial<{name: string; quantity: number; fakeQuantity: number; isCX: boolean}>,
) {
	const user = await getCurrentUser()

	if ((data.quantity !== undefined || data.fakeQuantity !== undefined) && user) {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const updateData: any = {}
		if (data.quantity !== undefined) updateData.quantity = data.quantity
		if (data.fakeQuantity !== undefined) updateData.fakeQuantity = data.fakeQuantity

		await prisma.userPart.upsert({
			where: {
				userId_partId: {
					userId: user.id,
					partId: id,
				},
			},
			create: {
				userId: user.id,
				partId: id,
				quantity: data.quantity ?? 0,
				fakeQuantity: data.fakeQuantity ?? 0,
			},
			update: updateData,
		})
	}

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const {quantity, fakeQuantity, ...otherData} = data
	if (Object.keys(otherData).length > 0) {
		await prisma.part.update({
			where: {id},
			data: otherData,
		})
	}

	revalidatePath('/')
}

export async function updateFakeStock(partId: string, fakeQuantity: number) {
	return updatePart(partId, {fakeQuantity})
}

// Deprecated/Legacy stub to prevent breakage if called
export async function ensureFakePart(partId: string): Promise<PartWithUsage> {
	const parts = await getParts()
	const p = parts.find(x => x.id === partId)
	if (!p) throw new Error('Part not found')
	return p
}

// --- DECK & BUILD ACTIONS ---
// Helper to inject stock info into nested parts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPartWithStock(part: any, userParts: any[]) {
	if (!part) return null
	const up = userParts?.[0]
	return {
		...part,
		quantity: up?.quantity ?? 0,
		fakeQuantity: up?.fakeQuantity ?? 0,
	}
}

export async function getDecks() {
	const user = await getCurrentUser()
	if (!user) return []

	const decks = await prisma.deck.findMany({
		where: {userId: user.id},
		include: {
			builds: {
				include: {
					blade: {include: {userParts: {where: {userId: user.id}}}},
					ratchet: {include: {userParts: {where: {userId: user.id}}}},
					bit: {include: {userParts: {where: {userId: user.id}}}},
					assistBlade: {include: {userParts: {where: {userId: user.id}}}},
					lockChip: {include: {userParts: {where: {userId: user.id}}}},
				},
			},
		},
		orderBy: {updatedAt: 'desc'},
	})

	return decks.map(deck => ({
		...deck,
		builds: deck.builds.map(build => ({
			...build,
			blade: mapPartWithStock(build.blade, build.blade?.userParts || []),
			ratchet: mapPartWithStock(build.ratchet, build.ratchet?.userParts || []),
			bit: mapPartWithStock(build.bit, build.bit?.userParts || []),
			assistBlade: mapPartWithStock(build.assistBlade, build.assistBlade?.userParts || []),
			lockChip: mapPartWithStock(build.lockChip, build.lockChip?.userParts || []),
		})),
	}))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function saveDeck(name: string, builds: any[]) {
	const user = await getCurrentUser()
	if (!user) throw new Error('Unauthorized')

	// Create new deck with builds
	await prisma.deck.create({
		data: {
			name,
			userId: user.id,
			builds: {
				create: builds.map(b => ({
					bladeId: b.blade?.id,
					ratchetId: b.ratchet?.id,
					bitId: b.bit?.id,
					assistBladeId: b.assistBlade?.id,
					lockChipId: b.lockChip?.id,
				})),
			},
		},
	})
	revalidatePath('/')
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateDeck(id: string, name: string, builds: any[]) {
	const user = await getCurrentUser()
	if (!user) throw new Error('Unauthorized')

	// Update deck: Update name, Replace builds
	await prisma.$transaction([
		prisma.deckBuild.deleteMany({where: {deckId: id}}),
		prisma.deck.update({
			where: {id},
			data: {
				name,
				builds: {
					create: builds.map(b => ({
						bladeId: b.blade?.id,
						ratchetId: b.ratchet?.id,
						bitId: b.bit?.id,
						assistBladeId: b.assistBlade?.id,
						lockChipId: b.lockChip?.id,
					})),
				},
			},
		}),
	])
	revalidatePath('/')
}

export async function deleteDeck(id: string) {
	const user = await getCurrentUser()
	if (!user) throw new Error('Unauthorized')

	await prisma.deck.delete({where: {id}})
	revalidatePath('/')
}

export async function getFreeBuilds() {
	const user = await getCurrentUser()
	if (!user) return []

	const builds = await prisma.freeBuild.findMany({
		where: {userId: user.id},
		include: {
			blade: {include: {userParts: {where: {userId: user.id}}}},
			ratchet: {include: {userParts: {where: {userId: user.id}}}},
			bit: {include: {userParts: {where: {userId: user.id}}}},
			assistBlade: {include: {userParts: {where: {userId: user.id}}}},
			lockChip: {include: {userParts: {where: {userId: user.id}}}},
		},
		orderBy: {createdAt: 'desc'},
	})

	return builds.map(build => ({
		...build,
		blade: mapPartWithStock(build.blade, build.blade?.userParts || []),
		ratchet: mapPartWithStock(build.ratchet, build.ratchet?.userParts || []),
		bit: mapPartWithStock(build.bit, build.bit?.userParts || []),
		assistBlade: mapPartWithStock(build.assistBlade, build.assistBlade?.userParts || []),
		lockChip: mapPartWithStock(build.lockChip, build.lockChip?.userParts || []),
	}))
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function createFreeBuild(build: any) {
	const user = await getCurrentUser()
	if (!user) throw new Error('Unauthorized')

	await prisma.freeBuild.create({
		data: {
			userId: user.id,
			name: build.name || `Build ${new Date().toLocaleDateString()}`,
			bladeId: build.bladeId,
			ratchetId: build.ratchetId,
			bitId: build.bitId,
			assistBladeId: build.assistBladeId,
			lockChipId: build.lockChipId,
		},
	})
	revalidatePath('/')
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateFreeBuild(id: string, data: any) {
	const user = await getCurrentUser()
	if (!user) throw new Error('Unauthorized')

	await prisma.freeBuild.update({
		where: {id},
		data: {
			name: data.name,
			bladeId: data.bladeId,
			ratchetId: data.ratchetId,
			bitId: data.bitId,
			assistBladeId: data.assistBladeId,
			lockChipId: data.lockChipId,
		},
	})
	revalidatePath('/')
}

export async function deleteFreeBuild(id: string) {
	const user = await getCurrentUser()
	if (!user) throw new Error('Unauthorized')

	await prisma.freeBuild.delete({where: {id}})
	revalidatePath('/')
}

export async function deleteParts(ids: string[]) {
	// Admin function only? or remove from list?
	// Assuming this deletes the parts themselves
	await prisma.part.deleteMany({where: {id: {in: ids}}})
	revalidatePath('/')
}
