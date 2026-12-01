import type { Diet, Family, Meal, Member } from './types'

/** The strictest diet a meal satisfies, based on its tags. */
export function mealDiet(meal: Pick<Meal, 'tags'>): Diet {
  if (meal.tags.includes('vegetarian')) return 'veg'
  if (meal.tags.includes('pescatarian')) return 'pesc'
  return 'omni'
}

export function dietAllows(person: Diet, meal: Diet): boolean {
  if (person === 'omni') return true
  if (person === 'pesc') return meal !== 'omni'
  return meal === 'veg'
}

/** Household members who can't eat this meal. Empty means it works for everyone. */
export function membersWhoCantEat(meal: Pick<Meal, 'tags'>, family: Family): Member[] {
  const d = mealDiet(meal)
  return family.members.filter((m) => !dietAllows(m.diet, d))
}

export function sharesTaken(meal: Meal): number {
  return Object.values(meal.claims).reduce((a, b) => a + b, 0)
}
