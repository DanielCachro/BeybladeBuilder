import {Search, X} from 'lucide-react'

export default function SearchBar({
	value,
	onChange,
	placeholder = 'Search parts...',
}: {
	value: string
	onChange: (val: string) => void
	placeholder?: string
}) {
	return (
		<div className='relative group'>
			<div className='absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors'>
				<Search size={18} />
			</div>
			<input
				type='text'
				value={value}
				onChange={e => onChange(e.target.value)}
				placeholder={placeholder}
				className='w-full bg-slate-900/50 border border-slate-700 rounded-xl py-3 pl-10 pr-10 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all'
			/>
			{value && (
				<button
					onClick={() => onChange('')}
					className='absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-white transition-colors'>
					<X size={16} />
				</button>
			)}
		</div>
	)
}
