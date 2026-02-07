import React from 'react'

export type BuildStatus = {
	isValid: boolean
	isIncomplete: boolean
	hasLowStock: boolean
	messages: string[]
}

type BuildStatusProps = {
	status: BuildStatus
}

export function BuildStatusAlert({status}: BuildStatusProps) {
	if (status.isValid) return null

	return (
		<div
			className={`mt-3 p-2 rounded text-xs border ${
				status.isIncomplete
					? 'bg-red-900/40 border-red-700/50 text-red-200'
					: 'bg-orange-900/40 border-orange-700/50 text-orange-200'
			}`}>
			{status.isIncomplete ? '⚠️ Missing parts:' : '⚠️ Low stock:'} {status.messages.join(', ')}
		</div>
	)
}

export function BuildStatusOverlay({status, rounded = 'rounded-2xl'}: BuildStatusProps & {rounded?: string}) {
	return (
		<>
			{status.isIncomplete && (
				<div
					className={`absolute inset-0 ${rounded} bg-linear-to-r from-red-500/10 to-transparent pointer-events-none`}
				/>
			)}
			{status.hasLowStock && !status.isIncomplete && (
				<div
					className={`absolute inset-0 ${rounded} bg-linear-to-r from-orange-500/10 to-transparent pointer-events-none`}
				/>
			)}
		</>
	)
}

export function getCardStyles(status: BuildStatus) {
	if (status.isIncomplete) return 'bg-red-950/30 border-red-500/50'
	if (status.hasLowStock) return 'bg-orange-950/30 border-orange-500/50'
	return 'bg-slate-800 border-slate-700'
}
