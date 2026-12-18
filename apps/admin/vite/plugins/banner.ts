import banner from 'vite-plugin-banner'

export default function createBanner() {
  return banner(`
/**
 * OpenFlower Admin
 * Copyright (c) 2026 OpenFlower contributors
 */
  `)
}
