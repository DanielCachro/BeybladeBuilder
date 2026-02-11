import Link from 'next/link'

export const Footer = () => {
	return (
		<footer className='py-12 px-6 bg-[#050608] border-t border-white/5'>
			<div className='container mx-auto flex flex-col md:flex-row justify-between items-center gap-6'>
				<div className='text-gray-400 text-sm'>
					&copy; {new Date().getFullYear()} Beyblade X Builder. All rights reserved.
				</div>
				<div className='flex gap-6 text-sm font-medium text-gray-400'>
					<Link href='/privacy' className='hover:text-[#155dfc] transition-colors'>
						Privacy
					</Link>
					<Link href='/terms' className='hover:text-[#155dfc] transition-colors'>
						Terms
					</Link>
					<Link href='/credits' className='hover:text-[#155dfc] transition-colors'>
						Credits
					</Link>
				</div>
			</div>
		</footer>
	)
}
