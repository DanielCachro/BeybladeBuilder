import {ContentPage} from '../_components/ContentPage'

export default function TermsPage() {
	return (
		<ContentPage title='Terms of Service' lastUpdated='February 11, 2026'>
			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>1. Service Usage</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					Beyblade X Builder is a free, fan-made application. It is provided &quot;as is&quot; without warranty of any
					kind.
				</p>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>2. Liability</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					By using this service, you agree that the developer assumes no responsibility for any:
				</p>
				<ul className='list-disc pl-6 text-gray-300 space-y-2 mb-4'>
					<li>Data loss (including saved builds or inventory).</li>
					<li>Service interruptions or downtime.</li>
					<li>Errors or inaccuracies in the provided information (part stats, images, etc.).</li>
				</ul>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>3. Intellectual Property</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					Beyblade is a registered trademark of Takara Tomy, Hasbro, and other respective owners. This project is not
					affiliated with, endorsed by, or sponsored by Takara Tomy or Hasbro.
				</p>
			</section>
		</ContentPage>
	)
}
