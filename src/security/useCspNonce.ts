import { useEffect } from 'react'
import { useRouter } from '@tanstack/react-router'
import { setNonce } from 'get-nonce'

/**
 * This response's Content Security Policy nonce (src/start.ts), for an inline
 * script or style element the site renders itself. The router holds it: on
 * the server from the request, in the browser from the page.
 */
export function useCspNonce(): string | undefined {
  return useRouter().options.ssr?.nonce
}

/**
 * Hands the nonce to the libraries that add their own style elements in the
 * browser: Mantine's scroll lock under dialogs (`react-remove-scroll`, through
 * `get-nonce`). Call it once, in the root document.
 */
export function useShareCspNonce(nonce: string | undefined): void {
  useEffect(() => {
    if (nonce) setNonce(nonce)
  }, [nonce])
}
