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
const hasIntegratedBit = !!item.hasIntegratedBit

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
// Find existing part
const existing = await prisma.part.findFirst({
where: {name: item.name, type: type, isCX: isCX},
})

if (existing) {
// Update metadata if changed
if (
existing.image !== item.imageUrl ||
JSON.stringify(existing.stats) !== JSON.stringify(item.stats) ||
existing.hasIntegratedBit !== hasIntegratedBit
) {
console.log(`Updating metadata for ${item.name}...`)
await prisma.part.update({
where: {id: existing.id},
data: {
image: item.imageUrl,
stats: item.stats,
hasIntegratedBit,
},
})
}
} else {
console.log(`Creating new part ${item.name}...`)
await prisma.part.create({
data: {
name: item.name,
type: type,
image: item.imageUrl,
isCX: isCX,
stats: item.stats,
hasIntegratedBit,
},
})
}
} catch (e) {
console.error(`Error processing ${item.name}:`, e)
}
}
}

main()
.catch((e) => {
console.error(e)
process.exit(1)
})
.finally(async () => {
await prisma.$disconnect()
})
