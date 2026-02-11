import Link from 'next/link'
import Image from 'next/image'

export const Navbar = () => {
	return (
		<nav className='fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-[#0B0E14]/70 border-b border-white/10'>
			<div className='max-w-7xl mx-auto px-6 h-16 flex items-center justify-between'>
				<div className='flex items-center gap-2'>
					<Link href='/'>
						<Image
							src='/logo.png'
							alt='Beyblade X Builder'
							width={150}
							height={40}
							className='h-10 w-auto object-contain'
							priority
						/>
					</Link>
				</div>
				<div className='flex items-center gap-6'>
					<Link href='/auth/login' className='text-sm font-medium text-gray-400 hover:text-white transition-colors'>
						Log In
					</Link>
					<Link
						href='/auth/login'
						className='px-4 py-2 text-sm font-bold text-white bg-[#155dfc] rounded hover:bg-[#155dfc]/90 transition-all shadow-[0_0_15px_rgba(21,93,252,0.3)] hover:shadow-[0_0_25px_rgba(21,93,252,0.5)]'>
						Get Started
					</Link>
				</div>
			</div>
		</nav>
	)
}
