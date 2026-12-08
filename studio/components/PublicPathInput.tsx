import {Card, Stack, Text} from '@sanity/ui'
import {useEffect, useMemo, useState} from 'react'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

/** Port the Astro dev server runs on when the Studio runs locally. */
const LOCAL_SITE_PORT = '4321'

/**
 * Resolve a stored "Public path" value into a URL the Studio can render.
 *
 * - Absolute URLs (`http(s)://`, `data:`, `blob:`) are used as-is.
 * - Root-relative paths (`/images/foo.png`) need an origin. In production the
 *   Studio ships at `/studio` on the same origin as the site, so they work
 *   directly. In local dev the Studio (`:3333`) and the Astro site (`:4321`)
 *   run on different ports, so we point at the site's dev server.
 * - Set `SANITY_STUDIO_SITE_URL` to override the origin explicitly.
 */
function resolvePublicUrl(value: string): string {
  if (!value) return ''
  if (/^(https?:|data:|blob:)/i.test(value)) return value
  if (!value.startsWith('/')) return value

  const env = (import.meta as unknown as {env?: Record<string, string>}).env ?? {}
  const configured = env.SANITY_STUDIO_SITE_URL

  let base = ''
  if (configured) {
    base = configured.replace(/\/$/, '')
  } else if (typeof window !== 'undefined' && LOCAL_HOSTS.has(window.location.hostname)) {
    base = `${window.location.protocol}//${window.location.hostname}:${LOCAL_SITE_PORT}`
  }

  return `${base}${value}`
}

/**
 * Input for the "Public path" (src) field. Renders the normal text input and,
 * when a value is present, a live thumbnail of the referenced image.
 */
export function PublicPathInput(props: any) {
  const value: unknown = props.value
  const [failed, setFailed] = useState(false)

  const url = useMemo(
    () => (typeof value === 'string' ? resolvePublicUrl(value) : ''),
    [value],
  )

  // Reset the error state whenever the resolved URL changes.
  useEffect(() => setFailed(false), [url])

  const thumbStyle = {
    display: 'block',
    width: '100%',
    maxHeight: 180,
    objectFit: 'contain',
  } as const

  return (
    <Stack space={3}>
      {props.renderDefault(props)}
      {url ? (
        <Card border radius={2} padding={2} tone="transparent">
          {failed ? (
            <Text size={1} muted>
              Couldn’t load “{String(value)}” — check the path exists in the site’s /public folder.
            </Text>
          ) : (
            <img
              src={url}
              alt=""
              loading="lazy"
              style={thumbStyle}
              onError={() => setFailed(true)}
            />
          )}
        </Card>
      ) : null}
    </Stack>
  )
}
