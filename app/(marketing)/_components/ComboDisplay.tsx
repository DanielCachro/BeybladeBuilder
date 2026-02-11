import Image from 'next/image'

export const ComboDisplay = () => {
	const images = ['/screenshots/builded%20beys.jpg', '/screenshots/created%20trounament%20deck.jpg']

	return (
		<section className='py-24 px-6 bg-[#080a0f] relative overflow-hidden'>
			<div className='container mx-auto text-center mb-16'>
				<h2 className='text-3xl font-bold text-white mb-12'>Create Ultimate Combo</h2>
				<div className='grid md:grid-cols-2 gap-8'>
					<div className='relative group rounded-xl overflow-hidden border border-white/5 bg-[#0B0E14] aspect-video'>
						<Image
							src={images[0]}
							alt='Free Build Mode'
							fill
							className='object-cover transition-transform duration-500 group-hover:scale-105'
						/>
					</div>
					<div className='relative group rounded-xl overflow-hidden border border-white/5 bg-[#0B0E14] aspect-video md:translate-y-16'>
						<Image
							src={images[1]}
							alt='Tournament Deck Construction'
							fill
							className='object-cover transition-transform duration-500 group-hover:scale-105'
						/>
					</div>
				</div>
			</div>
		</section>
	)
}
