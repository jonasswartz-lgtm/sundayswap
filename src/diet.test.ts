import { describe, expect, it } from 'vitest'
import { dietAllows, mealDiet, membersWhoCantEat, sharesTaken } from './diet'
import type { Family, Meal } from './types'

const fam: Family = {
  id: 'f',
  name: 'Test',
  members: [
    { name: 'A', diet: 'omni' },
    { name: 'B', diet: 'pesc' },
    { name: 'C', diet: 'veg' },
  ],
}

describe('diet fit', () => {
  it('reads the strictest diet from tags', () => {
    expect(mealDiet({ tags: ['vegetarian', 'nut-free'] })).toBe('veg')
    expect(mealDiet({ tags: ['pescatarian'] })).toBe('pesc')
    expect(mealDiet({ tags: ['contains meat'] })).toBe('omni')
    expect(mealDiet({ tags: [] })).toBe('omni')
  })
  it('lets pescatarians eat fish and veg, not meat', () => {
    expect(dietAllows('pesc', 'pesc')).toBe(true)
    expect(dietAllows('pesc', 'veg')).toBe(true)
    expect(dietAllows('pesc', 'omni')).toBe(false)
  })
  it('lists who in a household cannot eat a meal', () => {
    expect(membersWhoCantEat({ tags: ['contains meat'] }, fam).map((m) => m.name)).toEqual(['B', 'C'])
    expect(membersWhoCantEat({ tags: ['pescatarian'] }, fam).map((m) => m.name)).toEqual(['C'])
    expect(membersWhoCantEat({ tags: ['vegetarian'] }, fam)).toEqual([])
  })
  it('counts claimed shares', () => {
    expect(sharesTaken({ claims: { a: 1, b: 2 } } as unknown as Meal)).toBe(3)
  })
})
