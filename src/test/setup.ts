import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import {
  indexedDB as fakeIndexedDB,
  IDBKeyRange,
  IDBDatabase,
  IDBObjectStore,
  IDBIndex,
  IDBCursor,
  IDBTransaction,
  IDBRequest,
  IDBOpenDBRequest,
  IDBVersionChangeEvent,
  forceCloseDatabase,
} from 'fake-indexeddb'

// Dexie reads `globalThis.indexedDB` when a database is created. The jsdom
// test environment has no IndexedDB, so install the in-memory fake for every
// test file. Repository tests rely on this.
globalThis.indexedDB = fakeIndexedDB
globalThis.IDBKeyRange = IDBKeyRange
globalThis.IDBDatabase = IDBDatabase
globalThis.IDBObjectStore = IDBObjectStore
globalThis.IDBIndex = IDBIndex
globalThis.IDBCursor = IDBCursor
globalThis.IDBTransaction = IDBTransaction
globalThis.IDBRequest = IDBRequest
globalThis.IDBOpenDBRequest = IDBOpenDBRequest
globalThis.IDBVersionChangeEvent = IDBVersionChangeEvent

// jsdom lacks Pointer Capture, which vaul/Radix Dialog calls on pointerdown.
if (typeof Element !== 'undefined' && !Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
  Element.prototype.hasPointerCapture = () => false
}

// jsdom lacks matchMedia, which the PWA install section queries for
// standalone display mode.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  })
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  document.documentElement.classList.remove('dark')
  document.documentElement.style.colorScheme = ''
})

beforeEach(() => {
  // Tests run as a returning local-only user: vitest inherits the real
  // .env.local (Supabase configured), so without this flag the shell would
  // redirect to the first-run Welcome screen.
  window.localStorage.setItem('levelup.local-only', '1')
})

export { forceCloseDatabase }
