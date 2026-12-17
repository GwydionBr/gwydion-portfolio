/**
 * The site's Content Security Policy. Pages are rendered per request, so each
 * response gets its own nonce (`createNonce`): TanStack Start puts it on its
 * hydration scripts, the pre-paint scripts and Mantine's style tags carry it
 * too, and no other inline script or style element runs.
 *
 * Everything else comes from this origin: the Umami tracker and its events go
 * through `/lx` (rewritten to analytics.gwydion.dev in `vercel.json`, so the
 * browser never talks to that host), the fonts are bundled, the contact form
 * posts to `/api/contact`. Only images may also come from elsewhere: the
 * hosts the content's screenshots live on (`imageOrigins`, Self-Engine's).
 *
 * Mantine and the page transition set `style` attributes (CSS variables,
 * positions), which nonces cannot cover: only those are allowed inline
 * (`style-src-attr`), never a `<style>` element without the nonce.
 */
export function contentSecurityPolicy({
  nonce,
  imageOrigins,
  dev,
}: {
  nonce: string
  imageOrigins: readonly string[]
  dev: boolean
}): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'", `'nonce-${nonce}'`],
    // Vite's dev server injects every stylesheet as a `<style>` element without the nonce.
    'style-src-elem': dev ? ["'self'", "'unsafe-inline'"] : ["'self'", `'nonce-${nonce}'`],
    'style-src-attr': ["'unsafe-inline'"],
    'img-src': ["'self'", 'data:', ...imageOrigins],
    'font-src': ["'self'"],
    // Vite's dev server pushes updates over a WebSocket.
    'connect-src': dev ? ["'self'", 'ws:'] : ["'self'"],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-src': ["'none'"],
    'frame-ancestors': ["'none'"],
  }
  const policy = Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(' ')}`)
  if (!dev) policy.push('upgrade-insecure-requests')
  return policy.join('; ')
}

/** A fresh nonce for one response: 128 random bits, base64. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}
