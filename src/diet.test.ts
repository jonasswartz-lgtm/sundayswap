import { describe, expect, it } from 'vitest'
import { conflicts, dietAllows, fitText, mealDiet, sharesTaken } from './diet'
import type { Family, Meal } from './types'

const fam: Family = {
  id: 'f',
  name: 'Test',
  members: [
    { name: 'A', diet: 'omni', restrictions: [] },
    { name: 'B', diet: 'pesc', restrictions: [] },
    { name: 'C', diet: 'veg', restrictions: [] },
    { name: 'D', diet: 'vegan', restrictions: [] },
    { name: 'E', diet: 'omni', restrictions: ['gluten-free'] },
  ],
}
const names = (tags: Meal['tags']) => conflicts({ tags }, fam).map((c) => c.member.name)

describe('diet fit', () => {
  it('reads the strictest diet from tags', () => {
    expect(mealDiet({ tags: ['vegan'] })).toBe('vegan')
    expect(mealDiet({ tags: ['vegetarian', 'nut-free'] })).toBe('veg')
    expect(mealDiet({ tags: ['pescatarian'] })).toBe('pesc')
    expect(mealDiet({ tags: ['contains meat'] })).toBe('omni')
    expect(mealDiet({ tags: [] })).toBe('omni')
  })
  it('orders diets from least to most strict', () => {
    expect(dietAllows('pesc', 'veg')).toBe(true)
    expect(dietAllows('pesc', 'omni')).toBe(false)
    expect(dietAllows('veg', 'vegan')).toBe(true)
    expect(dietAllows('vegan', 'veg')).toBe(false)
  })
  it('lists who cannot eat a meal, including allergies', () => {
    expect(names(['contains meat'])).toEqual(['B', 'C', 'D', 'E'])
    expect(names(['pescatarian', 'gluten-free'])).toEqual(['C', 'D'])
    expect(names(['vegetarian'])).toEqual(['D', 'E'])
    expect(names(['vegan', 'gluten-free'])).toEqual([])
  })
  it('treats vegan meals as dairy- and egg-free', () => {
    const f: Family = { id: 'g', name: 'G', members: [{ name: 'X', diet: 'omni', restrictions: ['dairy-free', 'egg-free'] }] }
    expect(conflicts({ tags: ['vegan'] }, f)).toEqual([])
    expect(conflicts({ tags: ['vegetarian'] }, f)[0].reasons).toEqual(['no dairy', 'no eggs'])
  })
  it('explains the conflict in one sentence', () => {
    const f: Family = { id: 'h', name: 'H', members: [{ name: 'Sam', diet: 'pesc', restrictions: ['gluten-free'] }] }
    expect(fitText({ tags: ['contains meat'] }, f).text).toBe('Not for Sam (pescatarian, no gluten)')
  })
  it('counts claimed shares', () => {
    expect(sharesTaken({ claims: { a: 1, b: 2 } } as unknown as Meal)).toBe(3)
  })
})
