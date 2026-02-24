import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { prisma } from '@/lib/prisma'

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Public routes that don't require authentication
  const publicRoutes = [
    '/',
    '/login',
    '/api/auth',
    '/invite',
    '/api/webhooks',
  ]
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || (route !== '/' && pathname.startsWith(`${route}/`))
  )

  if (isPublicRoute) {
    return NextResponse.next()
  }

  // Get token from JWT
  const isProduction = process.env.NODE_ENV === 'production'
  const cookieName = isProduction
    ? '__Secure-authjs.session-token'
    : 'authjs.session-token'

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    cookieName,
  })

  // Check if user is authenticated
  if (!token) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Verify user still exists and is active in database
  const user = await prisma.user.findUnique({
    where: { id: token.id as string },
    select: { isActive: true, role: true, email: true },
  })

  // If user doesn't exist or is inactive, clear session and redirect to login
  if (!user || !user.isActive) {
    const response = NextResponse.redirect(new URL('/login', request.url))
    response.cookies.delete('authjs.session-token')
    response.cookies.delete('__Secure-authjs.session-token')
    return response
  }

  // Admin routes - only superadmin can access
  if (pathname.startsWith('/admin')) {
    if (user.role !== 'superadmin') {
      return NextResponse.redirect(new URL('/', request.url))
    }
    return NextResponse.next()
  }

  // Client routes /c/[slug]/* - check if user belongs to the client
  const clientRouteMatch = pathname.match(/^\/c\/([^/]+)/)
  if (clientRouteMatch) {
    const slug = clientRouteMatch[1]

    // Superadmins can access any client
    if (token.role === 'superadmin') {
      return NextResponse.next()
    }

    // For regular users, verify client membership
    const clientUser = await prisma.clientUser.findFirst({
      where: {
        userId: token.id as string,
        client: {
          slug,
          isActive: true,
        },
      },
      select: { id: true },
    })

    if (!clientUser) {
      return NextResponse.redirect(new URL('/', request.url))
    }

    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
