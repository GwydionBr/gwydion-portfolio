import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'
import { siteContent } from '#/content'
import { contentSecurityPolicy, createNonce } from '#/security/contentSecurityPolicy'

const imageOrigins = siteContent.getImageOrigins()

/**
 * Gives every response its Content Security Policy, with a nonce of its own
 * that the router puts on the scripts it renders (`getRouter` reads it from
 * the request context).
 */
const contentSecurityPolicyMiddleware = createMiddleware().server(async ({ next }) => {
  const nonce = createNonce()
  const result = await next({ context: { nonce } })
  result.response.headers.set(
    'Content-Security-Policy',
    contentSecurityPolicy({ nonce, imageOrigins, dev: import.meta.env.DEV }),
  )
  return result
})

export const startInstance = createStart(() => ({
  // Declaring request middleware replaces Start's default CSRF check on server functions, so it is kept here as Start sets it.
  requestMiddleware: [
    createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' }),
    contentSecurityPolicyMiddleware,
  ],
}))
