import {createClient} from '@/utils/supabase/server'
import {NextRequest, NextResponse} from 'next/server'

export async function GET(request: NextRequest) {
	const supabase = await createClient()

	const {data, error} = await supabase.auth.signInWithOAuth({
		provider: 'google',
		options: {
			redirectTo: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/callback`,
		},
	})

	if (error) {
		return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/auth/error`)
	}

	if (data.url) {
		return NextResponse.redirect(data.url)
	}

	return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/auth/error`)
}
