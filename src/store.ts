import { useCallback, useEffect, useState } from 'react'
import { nextSunday } from './dates'
import { sharesTaken } from './diet'
import type { DataApi } from './data'
import type { AppState } from './types'

/** Local demo data, kept in this browser only. */
const KEY = 'ladle-one:v2'

export function seedState(): AppState {
  const sunday = nextSunday()
  return {
    meFamilyId: 'swartz',
    families: [
      { id: 'swartz', name: 'The Swartz house', members: [{ name: 'Jonas', diet: 'omni', restrictions: [] }, { name: 'Partner', diet: 'pesc', restrictions: [] }, { name: 'Kid', diet: 'omni', restrictions: [] }] },
      { id: 'lee', name: 'The Lees', members: [{ name: 'Dana', diet: 'vegan', restrictions: [] }, { name: 'Sam', diet: 'veg', restrictions: [] }, { name: 'Ivy', diet: 'veg', restrictions: ['gluten-free'] }, { name: 'Theo', diet: 'omni', restrictions: [] }] },
      { id: 'okafor', name: 'The Okafors', members: [{ name: 'Chidi', diet: 'omni', restrictions: [] }, { name: 'Ada', diet: 'omni', restrictions: [] }, { name: 'Nneka', diet: 'omni', restrictions: ['nut-free', 'peanut-free'] }] },
    ],
    meals: [
      { id: 'm1', cookFamilyId: 'lee', sunday, title: 'Black bean enchiladas', notes: 'Red sauce, cheese on half the pan. Rice and slaw on the side.', tags: ['vegetarian', 'nut-free', 'peanut-free', 'kid-friendly'], shares: 3, pickupTime: '16:00', claims: { lee: 1, okafor: 1 } },
      { id: 'm2', cookFamilyId: 'okafor', sunday, title: 'Jollof rice with roast chicken', notes: 'Mild heat. Chicken packed separately from the rice.', tags: ['contains meat', 'gluten-free', 'dairy-free', 'peanut-free'], shares: 3, pickupTime: '16:30', claims: { okafor: 1, lee: 1 } },
      { id: 'm3', cookFamilyId: 'swartz', sunday, title: 'Salmon and white bean soup', notes: 'Lemony broth, crusty bread. Bread is the only gluten.', tags: ['pescatarian', 'dairy-free', 'nut-free', 'peanut-free'], shares: 3, pickupTime: '17:00', claims: { swartz: 1 } },
    ],
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.families?.length) {
        s.families.forEach((f) => f.members.forEach((m) => (m.restrictions ??= [])))
        return s
      }
    }
  } catch {
    // Storage unavailable or corrupt: fall back to sample data.
  }
  return seedState()
}

export function useLocalData(): DataApi {
  const [state, setState] = useState<AppState>(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      // Private mode or full storage: keep working in memory.
    }
  }, [state])
  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(structuredClone(s))), [])

  return {
    mode: 'demo',
    state,
    claim: async (id) => {
      const m = state.meals.find((x) => x.id === id)
      if (!m || sharesTaken(m) >= m.shares) throw new Error('All shares of this meal are claimed')
      update((s) => {
        s.meals.find((x) => x.id === id)!.claims[s.meFamilyId] = 1
        return s
      })
    },
    release: async (id) =>
      update((s) => {
        const m = s.meals.find((x) => x.id === id)
        if (m) delete m.claims[s.meFamilyId]
        return s
      }),
    saveMeal: async (sunday, d) =>
      update((s) => {
        const m = s.meals.find((x) => x.sunday === sunday && x.cookFamilyId === s.meFamilyId)
        if (m) Object.assign(m, d)
        else s.meals.push({ id: crypto.randomUUID(), cookFamilyId: s.meFamilyId, sunday, claims: { [s.meFamilyId]: 1 }, ...d })
        return s
      }),
    deleteMeal: async (sunday) =>
      update((s) => ({ ...s, meals: s.meals.filter((x) => !(x.sunday === sunday && x.cookFamilyId === s.meFamilyId)) })),
    saveMembers: async (members) =>
      update((s) => {
        const f = s.families.find((x) => x.id === s.meFamilyId)
        if (f) f.members = members
        return s
      }),
    switchFamily: (id) => update((s) => ({ ...s, meFamilyId: id })),
    reset: () => setState(seedState()),
  }
}
