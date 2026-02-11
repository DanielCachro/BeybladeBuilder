import {Footer} from './_components/Footer'
import {Navbar} from './_components/Navbar'

export default function MarketingLayout({children}: {children: React.ReactNode}) {
	return (
		<div className='min-h-screen flex flex-col bg-[#0B0E14] text-gray-200 selection:bg-[#155dfc]/30 selection:text-white font-sans'>
			<Navbar />
			<main className='flex-1 w-full'>{children}</main>
			<Footer />
		</div>
	)
}
