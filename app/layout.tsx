import AnalyticsWrapper from '@/app/AnalyticsWrapper'
import CookieConsent from '@/app/CookieConsent'
import type {Metadata} from 'next'
import {Geist, Geist_Mono} from 'next/font/google'
import './globals.css'

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
})

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
})

export const metadata: Metadata = {
	// --- DODAJ TO TUTAJ ---
	metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'),
	// ----------------------

	title: 'Beyblade X Builder - Deck & Inventory Tracker',
	description:
		'The ultimate tool for Beyblade X bladers. Manage your inventory, create beyblade builds, build tournament decks, track compatibilities, and optimize your combos.',
	keywords: [
		'Beyblade X',
		'Beyblade',
		'Deck Builder',
		'Tournament',
		'Inventory Tracker',
		'Blade',
		'Ratchet',
		'Bit',
		'WBBA',
		'WBO',
		'Takara Tomy',
		'Hasbro',
	],
	authors: [{name: 'Daniel Cachro', url: 'https://github.com/DanielCachro'}],
	openGraph: {
		type: 'website',
		locale: 'en_US',
		url: process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000',
		title: 'Beyblade X Builder - Deck & Inventory Tracker',
		description:
			'Build, track, and optimize your Beyblade X collection. Create tournament decks, manage your inventory, and check part availability.',
		siteName: 'Beyblade X Builder',
	},
	twitter: {
		card: 'summary_large_image',
	},
	robots: {
		index: true,
		follow: true,
	},
}

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<html lang='en'>
			<body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
				<AnalyticsWrapper />
				{children}
				<CookieConsent />
			</body>
		</html>
	)
}
