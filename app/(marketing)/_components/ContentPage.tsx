import {ArrowLeft} from 'lucide-react'
import Link from 'next/link'
import {ReactNode} from 'react'

interface ContentPageProps {
	title: string
	children: ReactNode
	lastUpdated?: string
}

export const ContentPage = ({title, children, lastUpdated}: ContentPageProps) => {
	return (
		<div className='text-white pt-24 pb-12 w-full'>
			<div className='max-w-3xl mx-auto px-6'>
				<Link
					href='/'
					className='inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 group'>
					<ArrowLeft className='w-4 h-4 group-hover:-translate-x-1 transition-transform' />
					<span>Back to Home</span>
				</Link>
				<h1 className='text-4xl font-bold mb-8 tracking-tight text-white border-b border-white/10 pb-4'>{title}</h1>
				<div className='prose prose-invert prose-blue max-w-none'>{children}</div>
				{lastUpdated && (
					<div className='mt-12 text-sm text-gray-500 border-t border-white/10 pt-4'>Last updated: {lastUpdated}</div>
				)}
			</div>
		</div>
	)
}
