import {Features} from './_components/Features'
import {Footer} from './_components/Footer'
import {ComboDisplay} from './_components/ComboDisplay'
import {Hero} from './_components/Hero'
import {Navbar} from './_components/Navbar'

export default function LandingPage() {
	return (
		<main className='min-h-screen bg-[#0B0E14] text-gray-200 selection:bg-[#155dfc]/30 selection:text-white font-sans'>
			<Navbar />
			<Hero />
			<Features />
			<ComboDisplay />
			<Footer />
		</main>
	)
}
