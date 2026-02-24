'use client'

import { useParams } from "next/navigation"
import { ClientInviteAcceptance } from "./client-invite-acceptance"

export default function ClientInvitePage() {
  const params = useParams<{ token: string }>()

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <ClientInviteAcceptance token={params.token} />
    </div>
  )
}
