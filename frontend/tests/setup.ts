import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
afterEach(cleanup)
// Production routes load in separate chunks; allow their import and API state to settle.
configure({ asyncUtilTimeout: 3000 })
// jsdom does not implement the browser's native dialog top layer/focus trap.
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open')
}
Object.defineProperty(window, 'matchMedia', {
  value: vi.fn().mockImplementation(() => ({ matches: false })),
})
