'use client'

import {AnimatePresence, motion} from 'framer-motion'
import Link from 'next/link'
import {useEffect, useState} from 'react'

export default function CookieConsent() {
	const [isVisible, setIsVisible] = useState(false)

	useEffect(() => {
		// Check if user has already made a choice
		const consent = localStorage.getItem('cookieConsent')
		if (!consent) {
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setIsVisible(true)
		}
	}, [])

	const handleAccept = () => {
		localStorage.setItem('cookieConsent', 'accepted')
		// Dispatch event so AnalyticsWrapper knows to enable
		window.dispatchEvent(new Event('cookie-consent-update'))
		setIsVisible(false)
	}

	const handleDecline = () => {
		localStorage.setItem('cookieConsent', 'declined')
		// Dispatch event to ensure analytics stay disabled
		window.dispatchEvent(new Event('cookie-consent-update'))
		setIsVisible(false)
	}

	return (
		<AnimatePresence>
			{isVisible && (
				<motion.div
					initial={{y: 100, opacity: 0}}
					animate={{y: 0, opacity: 1}}
					exit={{y: 50, opacity: 0}}
					transition={{duration: 0.4, type: 'spring', damping: 20, stiffness: 300}}
					className='fixed bottom-6 left-6 z-100 w-[calc(100%-3rem)] md:w-100'>
					<div className='bg-[#0B0E14]/90 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl overflow-hidden'>
						<div className='p-6'>
							<h3 className='text-lg font-bold text-white mb-2'>Cookie Consent</h3>
							<p className='text-sm text-gray-400 mb-4 leading-relaxed'>
								We use essential cookies for proper functionality. We&apos;d also like to use analytics cookies to help
								us improve your experience.{' '}
								<Link
									href='/privacy'
									className='text-[#155dfc] hover:text-[#155dfc]/80 underline decoration-[#155dfc]/30 underline-offset-4 transition-colors'>
									Learn more
								</Link>
							</p>

							<div className='flex gap-3'>
								<button
									onClick={handleAccept}
									className='flex-1 bg-[#155dfc] hover:bg-[#155dfc]/90 text-white text-sm font-bold py-2.5 px-4 rounded-lg transition-all shadow-[0_0_15px_rgba(21,93,252,0.3)] hover:shadow-[0_0_20px_rgba(21,93,252,0.5)]'>
									Accept
								</button>
								<button
									onClick={handleDecline}
									className='flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-bold py-2.5 px-4 rounded-lg transition-colors'>
									Decline
								</button>
							</div>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	)
}
