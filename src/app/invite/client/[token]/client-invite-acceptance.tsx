import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { getClientInvitationByToken } from "@/services/client-user-invitation-service"
import { getUserByEmail } from "@/services/user-service"
import { ClientInviteValid } from "./client-invite-valid"
import { ClientInviteExpired } from "./client-invite-expired"
import { ClientInviteNotFound } from "./client-invite-not-found"
import { ClientInviteAlreadyAccepted } from "./client-invite-already-accepted"

interface ClientInviteAcceptanceProps {
  token: string
}

export async function ClientInviteAcceptance({ token }: ClientInviteAcceptanceProps) {
  const invitation = await getClientInvitationByToken(token)

  if (!invitation) {
    return <ClientInviteNotFound />
  }

  if (invitation.acceptedAt) {
    return <ClientInviteAlreadyAccepted invitation={invitation} />
  }

  if (invitation.expiresAt < new Date()) {
    return <ClientInviteExpired invitation={invitation} />
  }

  const session = await auth()

  if (!session?.user) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/client/${token}`)}`
    redirect(loginUrl)
  }

  if (session.user.email !== invitation.email) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/client/${token}`)}`
    redirect(loginUrl)
  }

  const existingUser = await getUserByEmail(invitation.email)

  if (!existingUser) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/client/${token}`)}`
    redirect(loginUrl)
  }

  return (
    <ClientInviteValid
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
