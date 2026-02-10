'use server'

import {prisma} from '@/prisma/client'
import {revalidatePath} from 'next/cache'
import {Prisma} from '@/prisma/generated/prisma/client'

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
	createdAt: string
	updatedAt: string
}

export async function getParts(): Promise<PartWithUsage[]> {
	const parts = await prisma.part.findMany({
		include: {
			_count: {
				select: {
					freeBuildBlades: true,
					freeBuildRatchets: true,
					freeBuildBits: true,
					freeBuildAssistBlades: true,
					freeBuildLockChips: true,
				},
			},
		},
		orderBy: {createdAt: 'desc'},
	})

	// Map to flatten used count
	return parts.map(p => {
		const used =
			p._count.freeBuildBlades +
			p._count.freeBuildRatchets +
			p._count.freeBuildBits +
			p._count.freeBuildAssistBlades +
			p._count.freeBuildLockChips
		// destructure to remove _count from result
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const {_count, ...rest} = p
		return {
			...rest,
			createdAt: p.createdAt.toISOString(),
			updatedAt: p.updatedAt.toISOString(),
			usedInFreeBuilds: used,
		}
	})
}

export async function createPart(data: {name: string; type: string; quantity: number; isFake: boolean; isCX: boolean}) {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const createData: any = {
		name: data.name,
		type: data.type,
		quantity: data.quantity,
		isFake: data.isFake,
		isCX: data.type === 'BLADE' ? data.isCX : undefined,
	}

	await prisma.part.create({data: createData})
	revalidatePath('/')
}

export async function updatePart(
	id: string,
	data: Partial<{name: string; quantity: number; isFake: boolean; isCX: boolean}>,
) {
	await prisma.part.update({
		where: {id},
		data,
	})
	revalidatePath('/')
}

// New action to update fake stock by finding the counterpart or creating it
export async function updateFakeStock(originalPartId: string, quantity: number) {
	const original = await prisma.part.findUnique({where: {id: originalPartId}})
	if (!original) throw new Error('Part not found')

	// If the passed ID is ALREADY fake, just update it.
	if (original.isFake) {
		await prisma.part.update({
			where: {id: originalPartId},
			data: {quantity},
		})
		revalidatePath('/')
		return
	}

	// Otherwise we need to find the fake counterpart
	const fake = await prisma.part.findFirst({
		where: {
			name: original.name,
			type: original.type,
			isFake: true,
			isCX: original.isCX,
		},
	})

	if (fake) {
		await prisma.part.update({
			where: {id: fake.id},
			data: {
				quantity,
				// Sync metadata just in case it drifted or wasn't set
				image: original.image,
				stats: original.stats,
				hasIntegratedBit: original.hasIntegratedBit,
			},
		})
	} else {
		// Even if quantity is 0, if called explicitly we might want to create IT?
		// But in this specific function context (updateFakeStock), we only respected > 0.
		// We'll keep this logic here and add a helper for forcing creation.
		if (quantity > 0) {
			await prisma.part.create({
				data: {
					name: original.name,
					type: original.type,
					image: original.image, // Copy image
					stats: original.stats, // Copy stats
					hasIntegratedBit: original.hasIntegratedBit, // Copy integrated bit flag
					isCX: original.isCX,
					isFake: true,
					quantity: quantity,
				},
			})
		}
	}
	revalidatePath('/')
}

export async function ensureFakePart(originalId: string): Promise<PartWithUsage> {
	const original = await prisma.part.findUnique({where: {id: originalId}})
	if (!original) throw new Error('Original part not found')
	if (original.isFake) throw new Error('Part is already fake')

	let fake = await prisma.part.findFirst({
		where: {
			name: original.name,
			type: original.type,
			isFake: true,
			isCX: original.isCX,
		},
		include: {
			_count: {
				select: {
					freeBuildBlades: true,
					freeBuildRatchets: true,
					freeBuildBits: true,
					freeBuildAssistBlades: true,
					freeBuildLockChips: true,
				},
			},
		},
	})

	if (!fake) {
		fake = await prisma.part.create({
			data: {
				name: original.name,
				type: original.type,
				image: original.image,
				isCX: original.isCX,
				isFake: true,
				quantity: 0, // Start with 0 stock
				stats: original.stats,
				hasIntegratedBit: original.hasIntegratedBit,
			},
			include: {
				_count: {
					select: {
						freeBuildBlades: true,
						freeBuildRatchets: true,
						freeBuildBits: true,
						freeBuildAssistBlades: true,
						freeBuildLockChips: true,
					},
				},
			},
		})
		revalidatePath('/')
	} else {
		// Verify stats match original and self-heal if needed
		if (
			fake.stats !== original.stats ||
			fake.hasIntegratedBit !== original.hasIntegratedBit ||
			fake.image !== original.image
		) {
			fake = await prisma.part.update({
				where: {id: fake.id},
				data: {
					stats: original.stats,
					hasIntegratedBit: original.hasIntegratedBit,
					image: original.image,
				},
				include: {
					_count: {
						select: {
							freeBuildBlades: true,
							freeBuildRatchets: true,
							freeBuildBits: true,
							freeBuildAssistBlades: true,
							freeBuildLockChips: true,
						},
					},
				},
			})
			revalidatePath('/')
		}
	}

	// Map to PartWithUsage structure
	const used =
		fake._count.freeBuildBlades +
		fake._count.freeBuildRatchets +
		fake._count.freeBuildBits +
		fake._count.freeBuildLockChips +
		fake._count.freeBuildAssistBlades

	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const {_count, ...rest} = fake
	return {
		...rest,
		createdAt: fake.createdAt.toISOString(),
		updatedAt: fake.updatedAt.toISOString(),
		usedInFreeBuilds: used,
	}
}

export async function deletePart(id: string) {
	await prisma.part.delete({where: {id}})
	revalidatePath('/')
}

export async function getFreeBuilds() {
	const builds = await prisma.freeBuild.findMany({
		include: {
			blade: true,
			ratchet: true,
			bit: true,
			assistBlade: true,
			lockChip: true,
		},
		orderBy: {createdAt: 'desc'},
	})

	return JSON.parse(JSON.stringify(builds))
}

export async function createFreeBuild(data: {
	name: string
	bladeId?: string | null
	ratchetId?: string | null
	bitId?: string | null
	assistBladeId?: string | null
	lockChipId?: string | null
}) {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const createData: any = {
		name: data.name,
	}

	if (data.bladeId) createData.blade = {connect: {id: data.bladeId}}
	if (data.ratchetId) createData.ratchet = {connect: {id: data.ratchetId}}
	if (data.bitId) createData.bit = {connect: {id: data.bitId}}
	if (data.assistBladeId) createData.assistBlade = {connect: {id: data.assistBladeId}}
	if (data.lockChipId) createData.lockChip = {connect: {id: data.lockChipId}}

	await prisma.freeBuild.create({
		data: createData,
	})
	revalidatePath('/')
}

export async function updateFreeBuild(
	id: string,
	data: {
		name?: string
		bladeId?: string | null
		ratchetId?: string | null
		bitId?: string | null
		assistBladeId?: string | null
		lockChipId?: string | null
	},
) {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const updateData: any = {}
	if (data.name) updateData.name = data.name

	if (data.bladeId !== undefined) updateData.blade = data.bladeId ? {connect: {id: data.bladeId}} : {disconnect: true}
	if (data.ratchetId !== undefined)
		updateData.ratchet = data.ratchetId ? {connect: {id: data.ratchetId}} : {disconnect: true}
	if (data.bitId !== undefined) updateData.bit = data.bitId ? {connect: {id: data.bitId}} : {disconnect: true}
	if (data.assistBladeId !== undefined)
		updateData.assistBlade = data.assistBladeId ? {connect: {id: data.assistBladeId}} : {disconnect: true}
	if (data.lockChipId !== undefined)
		updateData.lockChip = data.lockChipId ? {connect: {id: data.lockChipId}} : {disconnect: true}

	await prisma.freeBuild.update({
		where: {id},
		data: updateData,
	})
	revalidatePath('/')
}

export async function deleteFreeBuild(id: string) {
	await prisma.freeBuild.delete({where: {id}})
	revalidatePath('/')
}

export async function getDecks() {
	const decks = await prisma.deck.findMany({
		include: {
			builds: {
				include: {
					blade: true,
					ratchet: true,
					bit: true,
					assistBlade: true,
					lockChip: true,
				},
			},
		},
		orderBy: {createdAt: 'desc'},
	})
	return JSON.parse(JSON.stringify(decks)) as Prisma.DeckGetPayload<{
		include: {
			builds: {
				include: {
					blade: true
					ratchet: true
					bit: true
					assistBlade: true
					lockChip: true
				}
			}
		}
	}>[]
}

export async function saveDeck(
	name: string,
	builds: Array<{
		bladeId?: string | null
		ratchetId?: string | null
		bitId?: string | null
		assistBladeId?: string | null
		lockChipId?: string | null
	}>,
) {
	await prisma.deck.create({
		data: {
			name,
			builds: {
				create: builds.map(b => ({
					bladeId: b.bladeId,
					ratchetId: b.ratchetId,
					bitId: b.bitId,
					assistBladeId: b.assistBladeId,
					lockChipId: b.lockChipId,
				})),
			},
		},
	})
	revalidatePath('/')
}

export async function updateDeck(
	id: string,
	data: {
		name?: string
		builds: Array<{
			id?: string
			bladeId?: string | null
			ratchetId?: string | null
			bitId?: string | null
			assistBladeId?: string | null
			lockChipId?: string | null
		}>
	},
) {
	await prisma.$transaction(async tx => {
		if (data.name) {
			await tx.deck.update({where: {id}, data: {name: data.name}})
		}

		if (data.builds) {
			// Replace all builds: Delete existing -> Create new
			// This handles reordering, adding/removing slots (3 vs 4), and updates simply.
			await tx.deckBuild.deleteMany({where: {deckId: id}})

			for (const build of data.builds) {
				await tx.deckBuild.create({
					data: {
						deckId: id,
						bladeId: build.bladeId,
						ratchetId: build.ratchetId,
						bitId: build.bitId,
						assistBladeId: build.assistBladeId,
						lockChipId: build.lockChipId,
					},
				})
			}
		}
	})

	revalidatePath('/')
}

export async function deleteDeck(id: string) {
	await prisma.deck.delete({where: {id}})
	revalidatePath('/')
}
