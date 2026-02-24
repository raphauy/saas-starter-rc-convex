"use client"

import { XCircle } from "lucide-react"

interface InstanceConnectionBadgeProps {
  instanceId: string
}

// Connection status checking requires an Evolution API call which is not
// available as a Convex query. Showing a static badge for now.
export function InstanceConnectionBadge({ instanceId }: InstanceConnectionBadgeProps) {
  return (
    <span className="flex items-center gap-1 text-muted-foreground">
      <XCircle className="h-3.5 w-3.5" />
      <span>N/A</span>
    </span>
  )
}
