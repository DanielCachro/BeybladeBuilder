'use client'

import {useRef, useState} from 'react'
import Image from 'next/image'
import {motion, useInView} from 'framer-motion'

export interface FeatureProps {
	title: string
	description: string
	imageSrc: string
	imageAlt: string
	reversed?: boolean
	badge?: string
}

export const FeatureCard = ({title, description, imageSrc, imageAlt, reversed, badge}: FeatureProps) => {
	const ref = useRef(null)
	const [imgError, setImgError] = useState(false)
	const isInView = useInView(ref, {once: true, margin: '-100px'})

	return (
		<div
			ref={ref}
			className={`flex flex-col ${reversed ? 'lg:flex-row-reverse' : 'lg:flex-row'} items-center gap-12 lg:gap-20 py-24`}>
			<motion.div
				initial={{opacity: 0, y: 50}}
				animate={isInView ? {opacity: 1, y: 0} : {opacity: 0, y: 50}}
				transition={{duration: 0.6}}
				className='flex-1 space-y-6'>
				{badge && (
					<span className='px-3 py-1 rounded bg-[#155dfc]/10 text-[#155dfc] text-sm font-bold uppercase tracking-wider'>
						{badge}
					</span>
				)}
				<h3 className='mt-3 text-3xl md:text-4xl font-bold text-white'>{title}</h3>
				<p className='text-lg text-gray-400 leading-relaxed'>{description}</p>
			</motion.div>

			<motion.div
				initial={{opacity: 0, scale: 0.9}}
				animate={isInView ? {opacity: 1, scale: 1} : {opacity: 0, scale: 0.9}}
				transition={{duration: 0.6, delay: 0.2}}
				className='flex-1 w-full'>
				<div className='relative w-full aspect-video rounded-xl bg-[#0F1218] border border-white/10 overflow-hidden shadow-2xl group hover:shadow-[#155dfc]/10 transition-shadow '>
					{!imgError ? (
						<Image src={imageSrc} alt={imageAlt} fill className='object-cover' onError={() => setImgError(true)} />
					) : (
						<div className='w-full h-full flex items-center justify-center bg-gray-800'>
							<span className='text-gray-600'>{imageAlt}</span>
						</div>
					)}
					<div className='absolute inset-0 bg-linear-to-t from-[#0B0E14] to-transparent opacity-20' />
				</div>
			</motion.div>
		</div>
	)
}
