import {createClient} from '@/utils/supabase/server'
import {NextRequest, NextResponse} from 'next/server'

export async function GET(request: NextRequest) {
	const supabase = await createClient()

	const {error} = await supabase.auth.signOut()

	if (error) {
		return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/auth/error`)
	}

	return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}`)
}
