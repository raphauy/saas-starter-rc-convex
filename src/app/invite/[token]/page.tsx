'use client'

import { useParams } from "next/navigation"
import { InviteAcceptance } from "./invite-acceptance"

export default function InvitePage() {
  const params = useParams<{ token: string }>()

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <InviteAcceptance token={params.token} />
    </div>
  )
}
