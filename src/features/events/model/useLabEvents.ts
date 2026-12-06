import { createContext, useContext } from 'react'
import { eventMocks } from '../mocks/events'

export const LabEventsContext = createContext(eventMocks)

export function useLabEvents() {
  return useContext(LabEventsContext)
}
