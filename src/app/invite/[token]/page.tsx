import { Suspense } from "react"
import { InviteAcceptance } from "./invite-acceptance"
import { Loader2 } from "lucide-react"

interface InvitePageProps {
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

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Suspense fallback={<InviteLoading />}>
        <InviteAcceptance token={token} />
      </Suspense>
    </div>
  )
}
