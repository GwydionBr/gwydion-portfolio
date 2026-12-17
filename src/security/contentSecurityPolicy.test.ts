import { describe, expect, it } from 'vite-plus/test'
import { contentSecurityPolicy, createNonce } from './contentSecurityPolicy'

const directivesOf = (policy: string) =>
  new Map(
    policy.split('; ').map((directive) => {
      const [name = '', ...sources] = directive.split(' ')
      return [name, sources] as const
    }),
  )

describe('The Content Security Policy', () => {
  it('runs only scripts from the site itself or carrying the nonce of this response', () => {
    const policy = directivesOf(
      contentSecurityPolicy({ nonce: 'abc', imageOrigins: [], dev: false }),
    )

    expect(policy.get('script-src')).toEqual(["'self'", "'nonce-abc'"])
    expect(policy.get('style-src-elem')).toEqual(["'self'", "'nonce-abc'"])
    expect(policy.get('object-src')).toEqual(["'none'"])
    expect(policy.get('frame-ancestors')).toEqual(["'none'"])
    expect(policy.has('upgrade-insecure-requests')).toBe(true)
  })

  it('talks to no other host: analytics and the contact form go through this origin', () => {
    const policy = contentSecurityPolicy({ nonce: 'abc', imageOrigins: [], dev: false })

    expect(policy).not.toMatch(/https?:/)
    expect(policy).not.toContain("'unsafe-eval'")
    expect(directivesOf(policy).get('connect-src')).toEqual(["'self'"])
  })

  it('loads images from the hosts of the screenshots too, and nothing else from them', () => {
    const policy = directivesOf(
      contentSecurityPolicy({ nonce: 'abc', imageOrigins: ['https://blob.example'], dev: false }),
    )

    expect(policy.get('img-src')).toEqual(["'self'", 'data:', 'https://blob.example'])
    expect(policy.get('script-src')).not.toContain('https://blob.example')
  })

  it("relaxes only what Vite's dev server needs in development", () => {
    const policy = directivesOf(
      contentSecurityPolicy({ nonce: 'abc', imageOrigins: [], dev: true }),
    )

    expect(policy.get('script-src')).toEqual(["'self'", "'nonce-abc'"])
    expect(policy.get('connect-src')).toContain('ws:')
    expect(policy.has('upgrade-insecure-requests')).toBe(false)
  })

  it('draws a fresh nonce for every response', () => {
    const nonce = createNonce()

    expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(createNonce()).not.toBe(nonce)
  })
})
