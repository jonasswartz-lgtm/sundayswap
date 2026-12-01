import { useCallback, useEffect, useRef, useState } from 'react'
import type { DataApi } from './data'
import { errorText, supabase } from './supabase'
import type { AppState, Diet, Meal, MealTag, Restriction } from './types'

interface Row {
  family: { id: string; name: string; circle_id: string }[]
  members: { id: string; family_id: string; name: string; diet: Diet; restrictions: Restriction[] }[]
  meals: {
    id: string; cook_family_id: string; sunday: string; title: string; notes: string
    tags: MealTag[]; shares: number; pickup_time: string
  }[]
  claims: { meal_id: string; family_id: string; shares: number }[]
}

export type RemoteStatus =
  | { kind: 'loading' }
  | { kind: 'needs-setup' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; api: DataApi }

const must = <T,>(r: { data: T | null; error: unknown }): T => {
  if (r.error) throw r.error
  return r.data as T
}

/** Shared data for the signed-in family's circle, kept live with Supabase Realtime. */
export function useRemoteData(userId: string, sunday: string): RemoteStatus & { reload: () => void } {
  const sb = supabase!
  const [status, setStatus] = useState<RemoteStatus>({ kind: 'loading' })
  const ctx = useRef<{ familyId: string; circleId: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const login = must(await sb.from('family_logins').select('family_id').eq('user_id', userId).maybeSingle()) as { family_id: string } | null
      if (!login) {
        // Someone may have invited this email into their household.
        const joined = await sb.rpc('accept_household_invite')
        if (!joined.error && joined.data) return load()
        ctx.current = null
        setStatus({ kind: 'needs-setup' })
        return
      }
      const [circle, families, members, meals] = await Promise.all([
        sb.from('circles').select('id,name,invite_code').maybeSingle().then(must) as Promise<{ id: string; name: string; invite_code: string } | null>,
        sb.from('families').select('id,name,circle_id').order('created_at').then(must) as Promise<Row['family']>,
        sb.from('members').select('id,family_id,name,diet,restrictions').order('created_at').then(must) as Promise<Row['members']>,
        sb.from('meals').select('id,cook_family_id,sunday,title,notes,tags,shares,pickup_time').eq('sunday', sunday).order('pickup_time').then(must) as Promise<Row['meals']>,
      ])
      const isAdmin = !!must(await sb.rpc('is_admin').then((r) => (r.error ? { data: false, error: null } : r)))
      const claims = meals.length
        ? (must(await sb.from('claims').select('meal_id,family_id,shares').in('meal_id', meals.map((m) => m.id))) as Row['claims'])
        : []
      if (!circle) throw new Error('Could not load your group')
      ctx.current = { familyId: login.family_id, circleId: circle.id }
      const state: AppState = {
        meFamilyId: login.family_id,
        families: families.map((f) => ({
          id: f.id,
          name: f.name,
          members: members.filter((m) => m.family_id === f.id).map((m) => ({ id: m.id, name: m.name, diet: m.diet, restrictions: m.restrictions ?? [] })),
        })),
        meals: meals.map((m): Meal => ({
          id: m.id,
          cookFamilyId: m.cook_family_id,
          sunday: m.sunday,
          title: m.title,
          notes: m.notes,
          tags: m.tags,
          shares: m.shares,
          pickupTime: m.pickup_time.slice(0, 5),
          claims: Object.fromEntries(claims.filter((c) => c.meal_id === m.id).map((c) => [c.family_id, c.shares])),
        })),
      }
      setStatus({ kind: 'ready', api: makeApi(state, circle.name, circle.invite_code, isAdmin) })
    } catch (e) {
      setStatus({ kind: 'error', message: errorText(e) })
    }
    // makeApi is stable for our purposes; it closes over ctx and load via refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb, userId, sunday])

  const run = async (op: PromiseLike<{ error: unknown }>) => {
    const { error } = await op
    if (error) throw new Error(errorText(error))
    await load()
  }

  function makeApi(state: AppState, circleName: string, inviteCode: string, isAdmin: boolean): DataApi {
    const fam = () => ctx.current!.familyId
    return {
      mode: 'shared',
      state,
      isAdmin,
      reload: () => load(),
      leaveFamily: () => run(sb.rpc('leave_family')),
      circleName,
      inviteCode,
      claim: (mealId) => run(sb.from('claims').insert({ meal_id: mealId, family_id: fam() })),
      release: (mealId) => run(sb.from('claims').delete().eq('meal_id', mealId).eq('family_id', fam())),
      saveMeal: (day, d) =>
        run(
          sb.from('meals').upsert(
            {
              circle_id: ctx.current!.circleId,
              cook_family_id: fam(),
              sunday: day,
              title: d.title,
              notes: d.notes,
              tags: d.tags,
              shares: d.shares,
              pickup_time: d.pickupTime,
            },
            { onConflict: 'cook_family_id,sunday' },
          ),
        ),
      deleteMeal: (day) => run(sb.from('meals').delete().eq('cook_family_id', fam()).eq('sunday', day)),
      saveMembers: async (list) => {
        const keep = list.filter((m) => m.id).map((m) => m.id!)
        const current = state.families.find((f) => f.id === fam())?.members ?? []
        const gone = current.filter((m) => m.id && !keep.includes(m.id)).map((m) => m.id!)
        if (gone.length) {
          const { error } = await sb.from('members').delete().in('id', gone)
          if (error) throw new Error(errorText(error))
        }
        const rows = list.map((m) => ({ ...(m.id ? { id: m.id } : {}), family_id: fam(), name: m.name, diet: m.diet, restrictions: m.restrictions }))
        const existing = rows.filter((r) => 'id' in r)
        const fresh = rows.filter((r) => !('id' in r))
        if (existing.length) {
          const { error } = await sb.from('members').upsert(existing)
          if (error) throw new Error(errorText(error))
        }
        if (fresh.length) await run(sb.from('members').insert(fresh))
        else await load()
      },
      signOut: async () => {
        await sb.auth.signOut()
      },
    }
  }

  useEffect(() => {
    void load()
    const channel = sb
      .channel('board')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meals' }, () => void load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, () => void load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, () => void load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'families' }, () => void load())
      .subscribe()
    return () => {
      void sb.removeChannel(channel)
    }
  }, [sb, load])

  return { ...status, reload: load }
}
