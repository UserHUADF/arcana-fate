import { create } from 'zustand'
import { noFilters, type ArchiveFilters } from './filters'

// Keep searches available when returning from an opened record. Never
// persist the search text or an in-progress destructive confirmation.
export const useFilters = create<ArchiveFilters>(() => noFilters)
export const resetFilters = () => useFilters.setState(noFilters)
