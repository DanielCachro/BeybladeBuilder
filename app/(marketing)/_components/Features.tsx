import {FeatureCard} from './FeatureCard'

export const Features = () => {
	return (
		<section id='features' className='relative py-24 px-6 bg-[#0B0E14]'>
			<div className='absolute top-0 inset-x-0 h-px bg-linear-to-r from-transparent via-white/10 to-transparent' />
			<div className='container mx-auto'>
				<div className='text-center mb-20 space-y-4'>
					<h2 className='text-4xl font-black text-white'>Elevate Your Game</h2>
					<p className='text-gray-400 max-w-2xl mx-auto'>
						Build with precision using tools designed for the modern Blader.
					</p>
				</div>

				<FeatureCard
					title='Comprehensive Inventory & Stats'
					description='Visualize every part in your collection. Every Blade, Ratchet, and Bit comes with detailed statistics that auto-calculate for your final build.'
					imageSrc='/screenshots/dashboard.jpg'
					imageAlt='Inventory Dashboard'
					badge='Inventory Management'
				/>

				<FeatureCard
					title='Smart Free-Build Mode'
					description='Experiment freely. The system tracks your real-world inventory. If you use a part you don&#39;t own, it glows red to alert you of the shortage. Perfect for planning future purchases.'
					imageSrc='/screenshots/freebuilding%20bey.jpg'
					imageAlt='Free Build Mode'
					reversed
					badge='Free Build'
				/>

				<FeatureCard
					title='Tournament Deck Construction'
					description='Tournament regulations ready. Build decks of 3 to 6 Beyblades with strict validation. Unlike Free Build, parts here are containerized per deck, allowing you to test multiple loadouts without inventory conflicts.'
					imageSrc='/screenshots/assembling%20tournament%20deck.jpg'
					imageAlt='Deck Builder'
					badge='Tournament Decks'
				/>
			</div>
		</section>
	)
}
