"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { ClientInviteValid } from "./client-invite-valid"
import { ClientInviteExpired } from "./client-invite-expired"
import { ClientInviteNotFound } from "./client-invite-not-found"
import { ClientInviteAlreadyAccepted } from "./client-invite-already-accepted"

interface ClientInviteAcceptanceProps {
  token: string
}

export function ClientInviteAcceptance({ token }: ClientInviteAcceptanceProps) {
  const invitation = useQuery(api.clientUserInvitations.getByToken, { token })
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
    return <ClientInviteNotFound />
  }

  // Already accepted
  if (invitation.acceptedAt) {
    return (
      <ClientInviteAlreadyAccepted
        invitation={{
          email: invitation.email,
          client: {
            name: invitation.client?.name ?? "",
            slug: invitation.client?.slug ?? "",
          },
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
      <ClientInviteExpired
        invitation={{
          email: invitation.email,
          client: {
            name: invitation.client?.name ?? "",
          },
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
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/client/${token}`)}`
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
    const loginUrl = `/login?email=${encodeURIComponent(invitation.email)}&callbackUrl=${encodeURIComponent(`/invite/client/${token}`)}`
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
    <ClientInviteValid
      invitation={{
        id: invitation._id,
        token,
        email: invitation.email,
        role: invitation.role as "admin" | "operator",
        client: {
          id: invitation.client?._id ?? "",
          name: invitation.client?.name ?? "",
          slug: invitation.client?.slug ?? "",
          image: invitation.client?.image ?? null,
        },
        invitedBy: {
          name: invitation.invitedBy?.name ?? null,
          email: invitation.invitedBy?.email ?? "",
        },
        expiresAt: new Date(invitation.expiresAt),
      }}
    />
  )
}
