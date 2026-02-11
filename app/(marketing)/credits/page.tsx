import Link from 'next/link'
import {ContentPage} from '../_components/ContentPage'

export default function CreditsPage() {
	return (
		<ContentPage title='Credits'>
			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>Data & Resources</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					Documentation, images of parts, and statistical data were sourced from the community and:
				</p>
				<ul className='list-disc pl-6 text-gray-300 space-y-2'>
					<li>
						<Link
							href='https://papaananase-beep.github.io/Beyblade-app/'
							target='_blank'
							className='text-[#155dfc] hover:underline'>
							Beyblade App by PapaAnanase-Beep
						</Link>{' '}
						- An excellent resource for part images and statistics.
					</li>
				</ul>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>Libraries & Tools</h2>
				<ul className='list-disc pl-6 text-gray-300 space-y-2'>
					<li>
						<span className='font-medium text-white'>Next.js</span> - Examples/Framework
					</li>
					<li>
						<span className='font-medium text-white'>Lucide React</span> - Icons
					</li>
					<li>
						<span className='font-medium text-white'>Tailwind CSS</span> - Styling
					</li>
					<li>
						<span className='font-medium text-white'>Supabase</span> - Database & Auth
					</li>
				</ul>
			</section>

			<section>
				<h2 className='text-2xl font-semibold mb-4 text-white'>Disclaimers</h2>
				<p className='text-gray-300 leading-relaxed'>
					This project refers to &quot;Beyblade&quot; and uses assets related to the franchise for informational
					purposes only. All rights to the Beyblade franchise belong to Takara Tomy, Hasbro, and related entities.
				</p>
			</section>
		</ContentPage>
	)
}
