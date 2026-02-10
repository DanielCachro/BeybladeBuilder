export interface Stats {
	ATK: number
	DEF: number
	STM: number
	Waga: number // Weight in grams
	DASH: number
	'B-RES': number
}

// Parses "Key:Value, Key2:Value2" string
export function parseStats(statsStr: string | null | undefined): Partial<Stats> {
	if (!statsStr) return {}

	// Clean the string of potential non-standard whitespace
	const cleanStr = statsStr.replace(/\s+/g, ' ').trim()

	const result: Partial<Stats> = {}
	const pairs = cleanStr.split(',')

	pairs.forEach(pair => {
		const parts = pair.split(':')
		if (parts.length !== 2) return

		const key = parts[0].trim()
		let val = parts[1].trim()

		let numericVal = 0

		// Remove 'g' for Waga or any other non-numeric suffix
		// We can just extract the first float found
		const floatMatch = val.match(/-?\d+(\.\d+)?/)
		if (floatMatch) {
			numericVal = parseFloat(floatMatch[0])
		} else {
			// Fallback
			if (key === 'Waga') {
				val = val.replace('g', '')
			}
			numericVal = parseFloat(val)
		}

		if (!isNaN(numericVal)) {
			// Cast key to keyof Stats if it matches
			if (['ATK', 'DEF', 'STM', 'Waga', 'DASH', 'B-RES'].includes(key)) {
				result[key as keyof Stats] = numericVal
			}
		}
	})

	return result
}

export function calculateBuildStats(parts: {
	blade?: {stats?: string | null} | null
	ratchet?: {stats?: string | null} | null
	bit?: {stats?: string | null} | null
	assistBlade?: {stats?: string | null} | null
	lockChip?: {stats?: string | null} | null
}): Stats {
	const total: Stats = {
		ATK: 0,
		DEF: 0,
		STM: 0,
		Waga: 0,
		DASH: 0,
		'B-RES': 0,
	}

	const addStats = (stats: Partial<Stats>) => {
		if (stats.ATK) total.ATK += stats.ATK
		if (stats.DEF) total.DEF += stats.DEF
		if (stats.STM) total.STM += stats.STM
		if (stats.Waga) total.Waga += stats.Waga
		if (stats.DASH) total.DASH += stats.DASH
		if (stats['B-RES']) total['B-RES'] += stats['B-RES']
	}

	if (parts.blade?.stats) addStats(parseStats(parts.blade.stats))
	if (parts.ratchet?.stats) addStats(parseStats(parts.ratchet.stats))
	if (parts.bit?.stats) addStats(parseStats(parts.bit.stats))
	if (parts.assistBlade?.stats) addStats(parseStats(parts.assistBlade.stats))
	if (parts.lockChip?.stats) addStats(parseStats(parts.lockChip.stats))

	// Round weight to avoid floating point errors (e.g. 47.5000001)
	total.Waga = Math.round(total.Waga * 10) / 10

	return total
}
