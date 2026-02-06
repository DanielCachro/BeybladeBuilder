import {prisma} from './client'
import fs from 'fs/promises'
import path from 'path'

async function main() {
	const dataPath = path.join(__dirname, 'parts.json')

	try {
		await fs.access(dataPath)
	} catch (e) {
		console.error(`Data file not found at ${dataPath}`)
		process.exit(1)
	}

	const rawData = await fs.readFile(dataPath, 'utf-8')
	const data = JSON.parse(rawData)

	console.log(`Found ${data.length} items to process...`)

	for (const item of data) {
		let type = ''
		let isCX = false

		// Normalize type
		const rawType = item.type.trim()

		// Mapping Logic
		if (rawType === 'Bit') {
			type = 'BIT'
		} else if (rawType === 'Rachet' || rawType === 'Ratchet') {
			type = 'RATCHET'
		} else if (rawType === 'Blade' || rawType === 'Ux Blade' || rawType === 'Stormtrooper') {
			type = 'BLADE'
		} else if (rawType === 'Cx Main Blade') {
			type = 'BLADE'
			isCX = true
		} else if (rawType === 'Cx Assist Blade') {
			type = 'ASSIST_BLADE'
		} else if (rawType === 'Cx Lock Chip') {
			type = 'LOCK_CHIP'
		} else {
			if (rawType.includes('Blade')) {
				type = 'BLADE'
				if (rawType.includes('Cx')) isCX = true
			}
		}

		if (!type) {
			continue
		}

		try {
			const existing = await prisma.part.findFirst({
				where: {name: item.name, type: type, isFake: false},
			})

			if (!existing) {
				await prisma.part.create({
					data: {
						name: item.name,
						type: type,
						image: item.imageUrl,
						isCX: isCX,
						isFake: false,
						quantity: 0,
					},
				})
			}
		} catch (e) {
			console.error(`Error processing ${item.name}:`, e)
		}
	}
}

main()
	.then(async () => {
		await prisma.$disconnect()
	})
	.catch(async e => {
		console.error(e)
		await prisma.$disconnect()
		process.exit(1)
	})
