'use client'

import {motion, AnimatePresence} from 'framer-motion'
import {X, AlertCircle, CheckCircle, Info} from 'lucide-react'
import {useEffect, useState} from 'react'
import {createPortal} from 'react-dom'

export type AlertType = 'error' | 'success' | 'info' | 'confirm'

interface AlertDialogProps {
	isOpen: boolean
	onClose: () => void
	onConfirm?: () => void
	title: string
	message: string
	type?: AlertType
}

export default function AlertDialog({isOpen, onClose, onConfirm, title, message, type = 'info'}: AlertDialogProps) {
	const [mounted, setMounted] = useState(false)

	useEffect(() => {
		const timer = setTimeout(() => setMounted(true), 0)
		return () => clearTimeout(timer)
	}, [])

	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
		}
		if (isOpen) {
			window.addEventListener('keydown', handleEsc)
		}
		return () => window.removeEventListener('keydown', handleEsc)
	}, [isOpen, onClose])

	if (!mounted) return null

	const colors = {
		error: {
			bg: 'bg-red-950/90',
			border: 'border-red-500/50',
			icon: 'text-red-500',
			title: 'text-red-400',
			button: 'bg-red-600 hover:bg-red-500',
		},
		success: {
			bg: 'bg-green-950/90',
			border: 'border-green-500/50',
			icon: 'text-green-500',
			title: 'text-green-400',
			button: 'bg-green-600 hover:bg-green-500',
		},
		info: {
			bg: 'bg-slate-900/90',
			border: 'border-blue-500/50',
			icon: 'text-blue-500',
			title: 'text-blue-400',
			button: 'bg-blue-600 hover:bg-blue-500',
		},
		confirm: {
			bg: 'bg-slate-900/90',
			border: 'border-yellow-500/50',
			icon: 'text-yellow-500',
			title: 'text-yellow-400',
			button: 'bg-yellow-600 hover:bg-yellow-500',
		},
	}

	const style = colors[type]

	return createPortal(
		<AnimatePresence>
			{isOpen && (
				<div className='fixed inset-0 z-100 flex items-start justify-center pt-20 px-4'>
					{/* Backdrop */}
					<motion.div
						initial={{opacity: 0}}
						animate={{opacity: 1}}
						exit={{opacity: 0}}
						onClick={onClose}
						className='absolute inset-0 bg-black/60 backdrop-blur-sm'
					/>

					{/* Dialog */}
					<motion.div
						initial={{y: -50, opacity: 0, scale: 0.95}}
						animate={{y: 0, opacity: 1, scale: 1}}
						exit={{y: -20, opacity: 0, scale: 0.95}}
						className={`
relative w-full max-w-lg rounded-xl border p-6 shadow-2xl
${style.bg} ${style.border} text-slate-200
`}>
						<div className='flex gap-4'>
							<div className={`shrink-0 ${style.icon}`}>
								{type === 'error' && <AlertCircle size={32} />}
								{type === 'success' && <CheckCircle size={32} />}
								{(type === 'info' || type === 'confirm') && <Info size={32} />}
							</div>

							<div className='flex-1 gap-2 flex flex-col'>
								<h3 className={`text-xl font-bold ${style.title}`}>{title}</h3>
								<p className='text-slate-300 leading-relaxed'>{message}</p>

								<div className='mt-4 flex justify-end gap-3'>
									{type === 'confirm' && (
										<button
											onClick={onClose}
											className='px-6 py-2 rounded-lg font-bold text-slate-300 hover:bg-slate-800 transition-colors'>
											Cancel
										</button>
									)}
									<button
										onClick={() => {
											if (type === 'confirm' && onConfirm) onConfirm()
											onClose()
										}}
										className={`px-6 py-2 rounded-lg font-bold text-white transition-colors ${style.button}`}>
										{type === 'confirm' ? 'Confirm' : 'OK'}
									</button>
								</div>
							</div>

							<button
								onClick={onClose}
								className='text-slate-500 hover:text-white transition-colors self-start -mt-2 -mr-2'>
								<X size={20} />
							</button>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	)
}
