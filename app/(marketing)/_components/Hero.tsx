'use client'

import {useRef, useState} from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {motion, useScroll, useTransform} from 'framer-motion'
import {ArrowRight} from 'lucide-react'

export const Hero = () => {
	const ref = useRef(null)
	const {scrollYProgress} = useScroll({
		target: ref,
		offset: ['start start', 'end start'],
	})

	const y = useTransform(scrollYProgress, [0, 1], ['0%', '50%'])
	const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])
	const [imgError, setImgError] = useState(false)

	return (
		<section ref={ref} className='relative min-h-screen flex items-center justify-center overflow-hidden pt-20 px-6'>
			{/* Background Elements */}
			<div className='absolute inset-0 z-0'>
				<div className='absolute top-0 left-1/4 w-96 h-96 bg-[#155dfc]/10 rounded-full blur-3xl opacity-30 mix-blend-screen animate-pulse' />
				<div className='absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl opacity-30 mix-blend-screen' />
			</div>

			<div className='container mx-auto relative z-10 grid lg:grid-cols-2 gap-12 items-center'>
				<motion.div
					initial={{opacity: 0, x: -50}}
					animate={{opacity: 1, x: 0}}
					transition={{duration: 0.8, ease: 'easeOut'}}
					className='text-center lg:text-left space-y-8'>
					<div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#155dfc] text-xs font-bold tracking-wide uppercase'>
						<span className='relative flex h-2 w-2'>
							<span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-[#155dfc] opacity-75'></span>
							<span className='relative inline-flex rounded-full h-2 w-2 bg-[#155dfc]'></span>
						</span>
						Let It Rip!
					</div>
					<h1 className='text-5xl md:text-7xl font-black text-white leading-[1.1] tracking-tight'>
						Master the Arena. <br />
						<span className='text-transparent bg-clip-text bg-linear-to-r from-[#155dfc] to-blue-500'>
							Build the Perfect Deck.
						</span>
					</h1>
					<p className='text-lg md:text-xl text-gray-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed'>
						The ultimate inventory manager and team builder for Beyblade X competitors. Stats calculation, strict
						validations, and extensive part library.
					</p>
					<div className='flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4'>
						<Link
							href='/auth/login'
							className='group relative px-8 py-4 bg-[#155dfc] text-white font-black text-lg rounded overflow-hidden transition-all hover:scale-105'>
							<div className='absolute inset-0 w-full h-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300' />
							<span className='relative flex items-center gap-2'>
								Start Building Now <ArrowRight className='w-5 h-5' />
							</span>
						</Link>
						<Link
							href='#features'
							className='px-8 py-4 bg-white/5 border border-white/10 text-white font-bold text-lg rounded hover:bg-white/10 transition-all'>
							Explore Features
						</Link>
					</div>
				</motion.div>

				<motion.div style={{y, opacity}} className='relative hidden lg:block perspective-[1000px]'>
					<div className='relative w-full aspect-4/3 rounded-xl overflow-hidden shadow-2xl shadow-[#155dfc]/20 border border-white/10 group transform-[rotateY(12deg)_rotateX(6deg)] hover:transform-[rotateY(0deg)_rotateX(0deg)] transition-transform duration-700 ease-out'>
						<div className='absolute inset-0 bg-[#0F1218] flex flex-col'>
							<div className='h-8 bg-[#1A1D24] border-b border-white/5 flex items-center px-4 gap-2'>
								<div className='w-3 h-3 rounded-full bg-red-500/50' />
								<div className='w-3 h-3 rounded-full bg-yellow-500/50' />
								<div className='w-3 h-3 rounded-full bg-green-500/50' />
							</div>
							<div className='flex-1 p-4 flex items-center justify-center relative overflow-hidden'>
								{!imgError ? (
									<Image
										src='/screenshots/dashboard.jpg'
										alt='Dashboard'
										fill
										className='object-cover opacity-90'
										onError={() => setImgError(true)}
									/>
								) : (
									<div className='absolute inset-0 bg-linear-to-br from-gray-800 to-gray-900' />
								)}
							</div>
						</div>
					</div>
				</motion.div>
			</div>
		</section>
	)
}
