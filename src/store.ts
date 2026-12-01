import { useCallback, useEffect, useState } from 'react'
import { nextSunday } from './dates'
import type { AppState } from './types'

/**
 * Local-only store for the prototype. The shape matches the Supabase schema in
 * supabase/schema.sql so this hook can later be backed by the shared database.
 */
const KEY = 'sunday-swap:v1'

export function seedState(): AppState {
  const sunday = nextSunday()
  return {
    meFamilyId: 'swartz',
    families: [
      { id: 'swartz', name: 'The Swartz house', members: [{ name: 'Jonas', diet: 'omni' }, { name: 'Partner', diet: 'pesc' }, { name: 'Kid', diet: 'omni' }] },
      { id: 'lee', name: 'The Lees', members: [{ name: 'Dana', diet: 'veg' }, { name: 'Sam', diet: 'veg' }, { name: 'Ivy', diet: 'veg' }, { name: 'Theo', diet: 'omni' }] },
      { id: 'okafor', name: 'The Okafors', members: [{ name: 'Chidi', diet: 'omni' }, { name: 'Ada', diet: 'omni' }, { name: 'Nneka', diet: 'omni' }] },
    ],
    meals: [
      { id: 'm1', cookFamilyId: 'lee', sunday, title: 'Black bean enchiladas', notes: 'Red sauce, cheese on half the pan. Rice and slaw on the side.', tags: ['vegetarian', 'nut-free', 'kid-friendly'], shares: 3, pickupTime: '16:00', claims: { lee: 1, okafor: 1 } },
      { id: 'm2', cookFamilyId: 'okafor', sunday, title: 'Jollof rice with roast chicken', notes: 'Mild heat. Chicken packed separately from the rice.', tags: ['contains meat', 'gluten-free', 'dairy-free'], shares: 3, pickupTime: '16:30', claims: { okafor: 1, lee: 1 } },
      { id: 'm3', cookFamilyId: 'swartz', sunday, title: 'Salmon and white bean soup', notes: 'Lemony broth, crusty bread. Bread is the only gluten.', tags: ['pescatarian', 'dairy-free', 'nut-free'], shares: 3, pickupTime: '17:00', claims: { swartz: 1 } },
    ],
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.families?.length) return s
    }
  } catch {
    // Storage unavailable or corrupt: fall back to sample data.
  }
  return seedState()
}

export function useAppState() {
  const [state, setState] = useState<AppState>(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      // Private mode or full storage: keep working in memory.
    }
  }, [state])
  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(structuredClone(s))), [])
  const reset = useCallback(() => setState(seedState()), [])
  return { state, update, reset }
}
