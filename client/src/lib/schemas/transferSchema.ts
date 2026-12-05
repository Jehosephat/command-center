/**
 * Zod validation schemas for token transfer operations
 */

import { z } from 'zod'
import BigNumber from 'bignumber.js'
import { tryNormalizeGalaChainAddress } from '@/lib/address'

/**
 * Validate that a string is a valid GalaChain address format.
 * Accepts anything normalizeGalaChainAddress() can turn into a valid user ref:
 * client|<hex id>, service|<hex id>, eth|<40 hex>, or a 0x-prefixed Ethereum address
 * (surrounding whitespace and lowercase hex are fine; a bad checksum is not).
 */
export function isValidGalaChainAddress(address: string): boolean {
  if (!address || typeof address !== 'string') {
    return false
  }
  const normalized = tryNormalizeGalaChainAddress(address)
  if (!normalized) {
    return false
  }
  // client|/service| ids: hex, at least 20 chars
  if (!normalized.startsWith('eth|')) {
    return /^[a-fA-F0-9]{20,}$/.test(normalized.slice(normalized.indexOf('|') + 1))
  }
  return true
}

/**
 * Validate that a string is a valid positive number
 */
export function isValidAmount(amount: string): boolean {
  if (!amount || typeof amount !== 'string') {
    return false
  }

  const trimmed = amount.trim()
  if (trimmed === '' || trimmed === '.' || trimmed === '-') {
    return false
  }

  const bn = new BigNumber(trimmed)
  return !bn.isNaN() && bn.isPositive() && !bn.isZero()
}

/**
 * Check if amount is less than or equal to balance
 */
export function isWithinBalance(amount: string, balance: string): boolean {
  if (!isValidAmount(amount)) {
    return false
  }

  const amountBn = new BigNumber(amount.trim())
  const balanceBn = new BigNumber(balance)

  return amountBn.lte(balanceBn)
}

/**
 * Create a transfer form validation schema
 * @param maxBalance - The maximum balance available for transfer
 * @param fromAddress - The sender's address (for validating not sending to self)
 */
export function createTransferSchema(maxBalance: string, fromAddress: string) {
  return z.object({
    recipientAddress: z
      .string()
      .min(1, 'Recipient address is required')
      .refine(
        (val) => isValidGalaChainAddress(val),
        'Please enter a valid GalaChain address (e.g., client|abc123... or 0x...)'
      )
      .refine(
        (val) =>
          (tryNormalizeGalaChainAddress(val) ?? val).toLowerCase() !==
          (tryNormalizeGalaChainAddress(fromAddress) ?? fromAddress).toLowerCase(),
        'Cannot transfer to yourself'
      ),
    amount: z
      .string()
      .min(1, 'Amount is required')
      .refine(
        (val) => isValidAmount(val),
        'Please enter a valid positive amount'
      )
      .refine(
        (val) => isWithinBalance(val, maxBalance),
        `Amount exceeds available balance of ${maxBalance}`
      ),
  })
}

/**
 * Type for the transfer form values
 */
export type TransferFormValues = {
  recipientAddress: string
  amount: string
}

/**
 * Default transfer form values
 */
export const defaultTransferFormValues: TransferFormValues = {
  recipientAddress: '',
  amount: '',
}

/**
 * Format an amount for display (removes trailing zeros)
 */
export function formatAmount(amount: string, decimals: number = 8): string {
  if (!amount) return '0'

  const bn = new BigNumber(amount)
  if (bn.isNaN()) return '0'

  // Format with fixed decimals then remove trailing zeros
  return bn.decimalPlaces(decimals).toFormat()
}
