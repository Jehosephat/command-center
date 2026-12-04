/**
 * Tests for GalaChain address normalization
 */

import { describe, it, expect } from 'vitest'
import { normalizeGalaChainAddress, tryNormalizeGalaChainAddress } from '@/lib/address'

const CHECKSUMMED = 'acdD23A624bba422057508cF3eFc7af6975f6ebF'

describe('normalizeGalaChainAddress', () => {
  it('trims surrounding whitespace (pasted " eth|..." was rejected by the chain)', () => {
    expect(normalizeGalaChainAddress(` eth|${CHECKSUMMED}`)).toBe(`eth|${CHECKSUMMED}`)
    expect(normalizeGalaChainAddress(`eth|${CHECKSUMMED}\n`)).toBe(`eth|${CHECKSUMMED}`)
  })

  it('strips zero-width characters', () => {
    const zwsp = String.fromCharCode(0x200b)
    expect(normalizeGalaChainAddress(`${zwsp}eth|${CHECKSUMMED}`)).toBe(`eth|${CHECKSUMMED}`)
  })

  it('checksums lowercase eth| addresses', () => {
    expect(normalizeGalaChainAddress(`eth|${CHECKSUMMED.toLowerCase()}`)).toBe(`eth|${CHECKSUMMED}`)
  })

  it('converts 0x and bare addresses to eth|', () => {
    expect(normalizeGalaChainAddress(`0x${CHECKSUMMED}`)).toBe(`eth|${CHECKSUMMED}`)
    expect(normalizeGalaChainAddress(`0x${CHECKSUMMED.toLowerCase()}`)).toBe(`eth|${CHECKSUMMED}`)
    expect(normalizeGalaChainAddress(CHECKSUMMED)).toBe(`eth|${CHECKSUMMED}`)
  })

  it('lowercases the prefix', () => {
    expect(normalizeGalaChainAddress(`ETH|${CHECKSUMMED}`)).toBe(`eth|${CHECKSUMMED}`)
    expect(normalizeGalaChainAddress('Client|abc123')).toBe('client|abc123')
  })

  it('passes client| and service| refs through', () => {
    expect(normalizeGalaChainAddress('client|abc123')).toBe('client|abc123')
    expect(normalizeGalaChainAddress('service|ops')).toBe('service|ops')
  })

  it('rejects bad checksums, bad lengths and malformed refs', () => {
    expect(tryNormalizeGalaChainAddress(`eth|${CHECKSUMMED.slice(0, -3)}EBF`)).toBeNull()
    expect(tryNormalizeGalaChainAddress('eth|abc123')).toBeNull()
    expect(tryNormalizeGalaChainAddress(`eth|0x${CHECKSUMMED}`)).toBeNull()
    expect(tryNormalizeGalaChainAddress(`eth|${CHECKSUMMED}|x`)).toBeNull()
    expect(tryNormalizeGalaChainAddress('client|')).toBeNull()
    expect(tryNormalizeGalaChainAddress('client|abc def')).toBeNull()
    expect(tryNormalizeGalaChainAddress('foo|abc')).toBeNull()
    expect(tryNormalizeGalaChainAddress('')).toBeNull()
    expect(tryNormalizeGalaChainAddress('   ')).toBeNull()
  })
})
