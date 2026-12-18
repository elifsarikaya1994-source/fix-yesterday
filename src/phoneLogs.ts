import { createContext } from 'react'
import type { Log } from './model'

// Time logs made on the phone this morning, so the web shows them too
export const PhoneLogs = createContext<{ logs: Log[]; linkedPlan: string | null }>({ logs: [], linkedPlan: null })
