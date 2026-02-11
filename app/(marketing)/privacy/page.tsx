import {ContentPage} from '../_components/ContentPage'

export default function PrivacyPage() {
	return (
		<ContentPage title='Privacy Policy' lastUpdated='February 11, 2026'>
			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>1. Introduction</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					Welcome to Beyblade X Builder. We respect your privacy and are committed to protecting your personal data.
					This privacy policy will inform you as to how we look after your personal data when you visit our website and
					tell you about your privacy rights and how the law protects you.
				</p>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>2. Information We Collect</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					We may collect, use, store and transfer different kinds of personal data about you which we have grouped
					together follows:
				</p>
				<ul className='list-disc pl-6 text-gray-300 space-y-2 mb-4'>
					<li>
						<strong className='text-white'>Identity Data:</strong> includes username or similar identifier.
					</li>
					<li>
						<strong className='text-white'>Contact Data:</strong> includes email address.
					</li>
					<li>
						<strong className='text-white'>Technical Data:</strong> includes internet protocol (IP) address, your login
						data, browser type and version, time zone setting and location, browser plug-in types and versions,
						operating system and platform and other technology on the devices you use to access this website. We also
						use cookies and local storage technologies to maintain your active session and authentication status
						(provided by Supabase).
					</li>
					<li>
						<strong className='text-white'>Usage Data:</strong> includes information about how you use our website,
						products and services (e.g. deck builds and inventory management).
					</li>
				</ul>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>3. Third-Party Analytics</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					We use third-party analytics services to help us understand how our website is used and to improve our
					services. These services may collect information about your use of the website, such as your IP address, web
					browser, pages viewed, time spent on pages, links clicked and conversion information.
				</p>
				<ul className='list-disc pl-6 text-gray-300 space-y-2 mb-4'>
					<li>
						<strong className='text-white'>Vercel Analytics:</strong> We use Vercel Analytics to track page views and
						visitor numbers.
					</li>
					<li>
						<strong className='text-white'>Vercel Speed Insights:</strong> We use Vercel Speed Insights to analyze the
						performance of our website (e.g., loading times).
					</li>
				</ul>
				<p className='text-gray-300 leading-relaxed'>
					These services are only enabled if you have given your consent via our cookie banner.
				</p>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>4. How We Use Your Personal Data</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					We will only use your personal data when the law allows us to. Most commonly, we will use your personal data
					in the following circumstances:
				</p>
				<ul className='list-disc pl-6 text-gray-300 space-y-2 mb-4'>
					<li>To register you as a new customer.</li>
					<li>To provide the deck building and inventory services.</li>
					<li>To manage our relationship with you.</li>
					<li>To improve our website, products/services, marketing or customer relationships.</li>
				</ul>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>5. Data Security</h2>
				<p className='text-gray-300 leading-relaxed'>
					We have put in place appropriate security measures to prevent your personal data from being accidentally lost,
					used or accessed in an unauthorized way, altered or disclosed. In addition, we limit access to your personal
					data to those employees, agents, contractors and other third parties who have a business need to know.
				</p>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>6. Data Retention</h2>
				<p className='text-gray-300 leading-relaxed'>
					We will only retain your personal data for as long as necessary to fulfill the purposes we collected it for,
					including for the purposes of satisfying any legal, accounting, or reporting requirements. Generally, we
					retain your data as long as your account is active. If you delete your account, your personal data is removed
					from our databases.
				</p>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>7. Your Legal Rights</h2>
				<p className='text-gray-300 leading-relaxed'>
					Under certain circumstances, you have rights under data protection laws in relation to your personal data,
					including the right to request access, correction, erasure, restriction, transfer, to object to processing, to
					portability of data and (where the lawful ground of processing is consent) to withdraw consent.
				</p>
			</section>

			<section className='mb-8'>
				<h2 className='text-2xl font-semibold mb-4 text-white'>8. Third-Party Services</h2>
				<p className='text-gray-300 leading-relaxed mb-4'>
					We use trusted third-party services to operate our application:
				</p>
				<ul className='list-disc pl-6 text-gray-300 space-y-2'>
					<li>
						<strong className='text-white'>Supabase:</strong> We use Supabase for authentication and database services.
						Your data is stored securely on their servers.
					</li>
					<li>
						<strong className='text-white'>Hosting Provider:</strong> We use Vercel to host our application. Vercel may
						collect anonymous usage data and server logs (including IP addresses) to ensure service availability and
						security.
					</li>
				</ul>
			</section>

			<section>
				<h2 className='text-2xl font-semibold mb-4 text-white'>9. Contact Details</h2>
				<p className='text-gray-300 leading-relaxed'>
					If you have any questions about this privacy policy or our privacy practices, please contact us at:{' '}
					<a href='mailto:danielcachro@gmail.com' className='text-[#155dfc] hover:underline'>
						danielcachro@gmail.com
					</a>
					.
				</p>
			</section>
		</ContentPage>
	)
}
