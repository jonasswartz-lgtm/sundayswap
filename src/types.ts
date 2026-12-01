export type Diet = 'omni' | 'pesc' | 'veg'

export const DIET_LABELS: Record<Diet, string> = {
  omni: 'Eats everything',
  pesc: 'Pescatarian',
  veg: 'Vegetarian',
}

export const MEAL_TAGS = [
  'vegetarian',
  'pescatarian',
  'contains meat',
  'gluten-free',
  'dairy-free',
  'nut-free',
  'kid-friendly',
] as const
export type MealTag = (typeof MEAL_TAGS)[number]

export interface Member {
  id?: string
  name: string
  diet: Diet
}

export interface Family {
  id: string
  name: string
  members: Member[]
}

export interface Meal {
  id: string
  cookFamilyId: string
  /** ISO date (YYYY-MM-DD) of the Sunday this meal is shared. */
  sunday: string
  title: string
  notes: string
  tags: MealTag[]
  /** Family shares the cook makes, including their own. */
  shares: number
  /** Pickup time on Sunday, 24h "HH:MM". */
  pickupTime: string
  /** familyId -> shares claimed. The cook holds one share of their own meal. */
  claims: Record<string, number>
}

export interface AppState {
  meFamilyId: string
  families: Family[]
  meals: Meal[]
}
