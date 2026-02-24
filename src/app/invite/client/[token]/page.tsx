import { Suspense } from "react"
import { ClientInviteAcceptance } from "./client-invite-acceptance"
import { Loader2 } from "lucide-react"

interface ClientInvitePageProps {
  params: Promise<{ token: string }>
}

function InviteLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading invitation...</p>
      </div>
    </div>
  )
}

export default async function ClientInvitePage({ params }: ClientInvitePageProps) {
  const { token } = await params

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Suspense fallback={<InviteLoading />}>
        <ClientInviteAcceptance token={token} />
      </Suspense>
    </div>
  )
}
