import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { AuthContext } from './AuthContext'

interface AuthProviderProps {
  children: ReactNode
}

/**
 * Mantiene la sesión de Supabase sincronizada con la aplicación.
 * Primero se suscribe a `onAuthStateChange` y después recupera la sesión inicial.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    let hasReceivedAuthEvent = false

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      hasReceivedAuthEvent = true
      setSession(nextSession)

      if (event === 'SIGNED_OUT') {
        queryClient.clear()
      }

      if (event === 'INITIAL_SESSION') {
        setIsLoading(false)
      }
    })

    void supabase.auth
      .getSession()
      .then(({ data: sessionData }) => {
        if (!active) return
        // Si un evento de auth ya entregó una sesión más reciente, no la pisamos.
        if (!hasReceivedAuthEvent) {
          setSession(sessionData.session)
        }
        setIsLoading(false)
      })
      .catch(() => {
        if (!active) return
        setIsLoading(false)
      })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [queryClient])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading,
      isAuthenticated: session !== null,
    }),
    [session, isLoading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
