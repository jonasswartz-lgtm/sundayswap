/** A person's base diet, from least to most restrictive. */
export type Diet = 'omni' | 'pesc' | 'veg' | 'vegan'

export const DIET_LABELS: Record<Diet, string> = {
  omni: 'Eats everything',
  pesc: 'Pescatarian',
  veg: 'Vegetarian',
  vegan: 'Vegan',
}

/** Allergies and intolerances a person can have on top of their diet. */
export const RESTRICTIONS = [
  'gluten-free',
  'dairy-free',
  'egg-free',
  'nut-free',
  'peanut-free',
  'shellfish-free',
  'soy-free',
  'sesame-free',
] as const
export type Restriction = (typeof RESTRICTIONS)[number]

/** Short labels for people: "No gluten" reads better than "gluten-free" next to a name. */
export const RESTRICTION_LABELS: Record<Restriction, string> = {
  'gluten-free': 'No gluten',
  'dairy-free': 'No dairy',
  'egg-free': 'No eggs',
  'nut-free': 'No tree nuts',
  'peanut-free': 'No peanuts',
  'shellfish-free': 'No shellfish',
  'soy-free': 'No soy',
  'sesame-free': 'No sesame',
}

/** Exactly one base tag per meal. */
export const BASE_TAGS = ['vegan', 'vegetarian', 'pescatarian', 'contains meat'] as const
export type BaseTag = (typeof BASE_TAGS)[number]

export const EXTRA_TAGS = ['kid-friendly', 'spicy'] as const

export const MEAL_TAGS = [...BASE_TAGS, ...RESTRICTIONS, ...EXTRA_TAGS] as const
export type MealTag = (typeof MEAL_TAGS)[number]

export interface Member {
  id?: string
  name: string
  diet: Diet
  restrictions: Restriction[]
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
