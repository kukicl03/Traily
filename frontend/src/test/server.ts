// MSW server for tests only (IMPLEMENTATION_PLAN.md §1: mock data lives in tests, never in app code).
// Tests register handlers per case with `server.use(...)`; unhandled requests fail the test.
import { setupServer } from 'msw/node'

export const API = 'http://engine.test/api'

export const server = setupServer()
