import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { getInvitationByToken } from "@/services/invitation-service"
import { getUserByEmail } from "@/services/user-service"
import { InviteValid } from "./invite-valid"
import { InviteExpired } from "./invite-expired"
import { InviteNotFound } from "./invite-not-found"
import { InviteAlreadyAccepted } from "./invite-already-accepted"

interface InviteAcceptanceProps {
  token: string
}

export async function InviteAcceptance({ token }: InviteAcceptanceProps) {
  const invitation = await getInvitationByToken(token)

  if (!invitation) {
    return <InviteNotFound />
  }

  if (invitation.acceptedAt) {
    return <InviteAlreadyAccepted invitation={invitation} />
  }

  if (invitation.expiresAt < new Date()) {
    return <InviteExpired invitation={invitation} />
  }

  const session = await auth()

  if (!session?.user) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/${token}`)}`
    redirect(loginUrl)
  }

  if (session.user.email !== invitation.email) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/${token}`)}`
    redirect(loginUrl)
  }

  const existingUser = await getUserByEmail(invitation.email)

  if (!existingUser) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/${token}`)}`
    redirect(loginUrl)
  }

  return (
    <InviteValid
      invitation={{
        ...invitation,
        token,
      }}
      userState={{
        isAuthenticated: true,
        isCorrectUser: true,
        hasAccount: true,
        user: existingUser,
      }}
      session={session}
    />
  )
}
