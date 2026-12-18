import { createContext, useContext } from 'react'

export const TAGS = ['Call', 'Design', 'Meeting']

// Tags on the phone timer, shared by every place that shows it (web and phone)
export const TagsContext = createContext<{ tags: string[]; toggle: (t: string) => void }>({ tags: [], toggle: () => {} })
export const useTags = () => useContext(TagsContext)
