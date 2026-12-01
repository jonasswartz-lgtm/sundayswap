import type { AppState, Member } from './types'
import type { MealDraft } from './components/PostMeal'

/** What the screens need, whether data is local (demo) or shared (Supabase). */
export interface DataApi {
  mode: 'demo' | 'shared'
  state: AppState
  claim: (mealId: string) => Promise<void>
  release: (mealId: string) => Promise<void>
  saveMeal: (sunday: string, draft: MealDraft) => Promise<void>
  deleteMeal: (sunday: string) => Promise<void>
  saveMembers: (members: Member[]) => Promise<void>
  /** Demo only: act as another family. */
  switchFamily?: (familyId: string) => void
  /** Demo only. */
  reset?: () => void
  /** Shared only. */
  circleName?: string
  inviteCode?: string
  signOut?: () => Promise<void>
  /** Shared only: leave the family this login joined (e.g. by mistake). */
  leaveFamily?: () => Promise<void>
  /** Shared only: true for app admins (checked again on the server). */
  isAdmin?: boolean
  /** Shared only: fetch fresh data. */
  reload?: () => Promise<void>
}
