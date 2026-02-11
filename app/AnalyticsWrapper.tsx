'use client'

import {Analytics} from '@vercel/analytics/react'
import {SpeedInsights} from '@vercel/speed-insights/next'
import {useEffect, useState} from 'react'

export default function AnalyticsWrapper() {
	const [consent, setConsent] = useState<string | null>(null)

	useEffect(() => {
		// Check initial consent from localStorage
		// eslint-disable-next-line react-hooks/set-state-in-effect
		setConsent(localStorage.getItem('cookieConsent'))

		// Listener for updates
		const handleConsentUpdate = () => {
			setConsent(localStorage.getItem('cookieConsent'))
		}

		window.addEventListener('cookie-consent-update', handleConsentUpdate)

		return () => {
			window.removeEventListener('cookie-consent-update', handleConsentUpdate)
		}
	}, [])

	// Only render analytics if consent is explicitly accepted
	if (consent !== 'accepted') {
		return null
	}

	return (
		<>
			<Analytics />
			<SpeedInsights />
		</>
	)
}
