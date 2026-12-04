/**
 * GalaChain address (user ref) normalization.
 *
 * The chaincode's IsUserRef validator is strict: `eth|` refs must carry an
 * EIP-55 checksummed address with no `0x`, and the prefix must match exactly
 * (a stray leading space turns `" eth"` into an unknown prefix). Pasted
 * addresses routinely carry whitespace, invisible characters, a `0x` prefix
 * or all-lowercase hex, so every user-entered address goes through here
 * before it is put into a DTO.
 */

import { signatures } from '@gala-chain/api'

// Zero-width / BOM characters that survive copy-paste
const INVISIBLE_CHARS = new RegExp(
  `[${[0x200b, 0x200c, 0x200d, 0x2060, 0xfeff].map(c => String.fromCharCode(c)).join('')}]`,
  'g',
)

/**
 * Normalize a user-entered address to the form GalaChain accepts:
 *   - `0x<40 hex>` / `<40 hex>` / `eth|<40 hex>` -> `eth|<checksummed>`
 *   - `client|<id>` / `service|<id>`             -> unchanged (prefix lowercased)
 *
 * Throws if the address is malformed, including a mixed-case eth address whose
 * checksum is wrong (that usually means a typo).
 */
export function normalizeGalaChainAddress(input: string): string {
  const cleaned = (input ?? '').replace(INVISIBLE_CHARS, '').trim()
  if (!cleaned) {
    throw new Error('Address is empty')
  }
  if (/\s/.test(cleaned)) {
    throw new Error(`Address contains whitespace: ${input}`)
  }

  const pipe = cleaned.indexOf('|')
  if (pipe === -1) {
    // Bare Ethereum address, with or without 0x
    return `eth|${signatures.normalizeEthAddress(cleaned)}`
  }

  const prefix = cleaned.slice(0, pipe).toLowerCase()
  const rest = cleaned.slice(pipe + 1)
  if (!rest || rest.includes('|')) {
    throw new Error(`Invalid GalaChain address: ${input}`)
  }

  if (prefix === 'eth') {
    if (rest.toLowerCase().startsWith('0x')) {
      throw new Error(`Invalid GalaChain address: ${input}`)
    }
    return `eth|${signatures.normalizeEthAddress(rest)}`
  }
  if (prefix === 'client' || prefix === 'service') {
    return `${prefix}|${rest}`
  }

  throw new Error(`Invalid GalaChain address: ${input}`)
}

/** Like normalizeGalaChainAddress, but returns null instead of throwing. */
export function tryNormalizeGalaChainAddress(input: string): string | null {
  try {
    return normalizeGalaChainAddress(input)
  } catch {
    return null
  }
}
