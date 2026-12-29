import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const kv = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }))

vi.mock('cloudflare:workers', () => ({
  env: { SUBSCRIBERS: kv, TURNSTILE_SECRET: 't', CONTACT_RELAY_SECRET: 'r' },
}))
vi.mock('../cms', () => ({
  repository: { getSiteContent: async () => ({ email: 'autor@example.com' }) },
}))
vi.mock('./turnstile', () => ({ verifyTurnstile: async (token: unknown) => token === 'ok' }))

import { POST } from '../pages/api/subscribe'

const relay = vi.fn()

async function subscribe(email: string, token = 'ok') {
  const form = new FormData()
  form.set('email', email)
  form.set('cf-turnstile-response', token)
  const pending: Promise<unknown>[] = []
  const response = await POST({
    request: new Request('https://example.com/api/subscribe', { method: 'POST', body: form }),
    locals: { cfContext: { waitUntil: (p: Promise<unknown>) => pending.push(p) } },
  } as never)
  await Promise.all(pending)
  return response
}

const sentMails = () => relay.mock.calls.map(([, init]) => JSON.parse(init.body))

beforeEach(() => {
  kv.get.mockResolvedValue(null)
  kv.put.mockResolvedValue(undefined)
  relay.mockImplementation(async () => new Response('{}', { status: 200 }))
  vi.stubGlobal('fetch', relay)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe('POST /api/subscribe', () => {
  it('avisa al autor y confirma al suscriptor en un alta nueva', async () => {
    expect((await subscribe('Lectora@Example.com')).status).toBe(200)

    expect(kv.put).toHaveBeenCalledWith('lectora@example.com', expect.any(String))
    const mails = sentMails()
    expect(mails).toHaveLength(2)
    const notice = mails.find((m) => m.to === 'autor@example.com')
    const confirmation = mails.find((m) => m.to === 'lectora@example.com')
    expect(notice.reply_to_email).toBe('lectora@example.com')
    expect(notice.html).toContain('lectora@example.com')
    expect(confirmation.reply_to_email).toBe('autor@example.com')
  })

  it('no reenvía correos si la dirección ya estaba suscrita', async () => {
    kv.get.mockResolvedValue('2026-12-01T00:00:00.000Z')
    expect((await subscribe('lectora@example.com')).status).toBe(200)
    expect(relay).not.toHaveBeenCalled()
  })

  it('conserva la suscripción aunque falle un correo, e intenta el otro', async () => {
    relay.mockImplementationOnce(async () => new Response('', { status: 502 }))
    expect((await subscribe('lectora@example.com')).status).toBe(200)
    expect(kv.put).toHaveBeenCalledOnce()
    expect(relay).toHaveBeenCalledTimes(2)
  })

  it('no guarda ni envía nada si Turnstile rechaza o si KV falla', async () => {
    expect((await subscribe('lectora@example.com', 'malo')).status).toBe(400)
    expect(kv.put).not.toHaveBeenCalled()
    kv.put.mockRejectedValue(new Error('kv'))
    expect((await subscribe('lectora@example.com')).status).toBe(502)
    expect(relay).not.toHaveBeenCalled()
  })

  it('escapa el correo del visitante en el HTML del aviso', async () => {
    await subscribe('"<b>x</b>"@example.com')
    expect(sentMails().find((m) => m.to === 'autor@example.com').html).not.toContain('<b>x')
  })
})
