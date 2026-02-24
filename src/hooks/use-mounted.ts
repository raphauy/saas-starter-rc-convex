import * as React from 'react'

/**
 * Hook that returns true after the component has mounted on the client.
 * Useful for avoiding hydration mismatches with components that generate
 * unique IDs (like Radix UI components).
 */
export function useMounted() {
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  return mounted
}
