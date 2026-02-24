"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { InviteValid } from "./invite-valid"
import { InviteExpired } from "./invite-expired"
import { InviteNotFound } from "./invite-not-found"
import { InviteAlreadyAccepted } from "./invite-already-accepted"

interface InviteAcceptanceProps {
  token: string
}

export function InviteAcceptance({ token }: InviteAcceptanceProps) {
  const invitation = useQuery(api.invitations.getByToken, { token })
  const currentUser = useQuery(api.users.currentUser)
  const router = useRouter()

  // Still loading
  if (invitation === undefined || currentUser === undefined) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">{"Cargando invitaci\u00f3n..."}</p>
      </div>
    )
  }

  // Invitation not found
  if (invitation === null) {
    return <InviteNotFound />
  }

  // Already accepted
  if (invitation.acceptedAt) {
    return (
      <InviteAlreadyAccepted
        invitation={{
          email: invitation.email,
          invitedBy: {
            name: invitation.invitedBy?.name ?? null,
            email: invitation.invitedBy?.email ?? "",
          },
        }}
      />
    )
  }

  // Expired
  if (invitation.expiresAt < Date.now()) {
    return (
      <InviteExpired
        invitation={{
          email: invitation.email,
          invitedBy: {
            name: invitation.invitedBy?.name ?? null,
            email: invitation.invitedBy?.email ?? "",
          },
        }}
      />
    )
  }

  // Not authenticated - redirect to login
  if (currentUser === null) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/${token}`)}`
    router.push(loginUrl)
    return (
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">{"Redirigiendo al inicio de sesi\u00f3n..."}</p>
      </div>
    )
  }

  // Wrong user
  if (currentUser.email !== invitation.email) {
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/${token}`)}`
    router.push(loginUrl)
    return (
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">{"Redirigiendo al inicio de sesi\u00f3n..."}</p>
      </div>
    )
  }

  // Valid invitation, correct user
  return (
    <InviteValid
      invitation={{
        id: invitation._id,
        token,
        email: invitation.email,
        invitedBy: {
          name: invitation.invitedBy?.name ?? null,
          email: invitation.invitedBy?.email ?? "",
        },
        expiresAt: new Date(invitation.expiresAt),
      }}
    />
  )
}
