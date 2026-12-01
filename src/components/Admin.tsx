import { useCallback, useEffect, useState } from 'react'
import { errorText, supabase } from '../supabase'

interface Overview {
  circles: { id: string; name: string; invite_code: string }[]
  families: { id: string; circle_id: string; name: string; members: string[]; meals: number }[]
  users: { id: string; email: string; created_at: string; last_sign_in_at: string | null; family_id: string | null; is_admin: boolean }[]
}

/** Admin-only tools. The server rejects every call from non-admins. */
export function Admin({ onChanged }: { onChanged: () => void }) {
  const sb = supabase!
  const [data, setData] = useState<Overview | null>(null)
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('admin_overview')
    if (error) setErr(errorText(error))
    else setData(data as Overview)
  }, [sb])
  useEffect(() => { void load() }, [load])

  const act = async (fn: string, args: Record<string, string>, done: string) => {
    setErr('')
    setConfirm('')
    const { error } = await sb.rpc(fn, args)
    if (error) return setErr(errorText(error))
    setMsg(done)
    await load()
    onChanged()
  }

  if (err && !data) return <p className="error" role="alert">{err}</p>
  if (!data) return <p className="lede">Loading…</p>

  const famName = (id: string | null) => data.families.find((f) => f.id === id)?.name ?? 'No household'
  const date = (s: string | null) => (s ? new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'never')

  return (
    <div className="admin">
      <h2>Admin</h2>
      <p className="lede">Only you see this page. Changes take effect right away.</p>
      {err && <p className="error" role="alert">{err}</p>}
      {msg && <p className="ok" role="status">{msg}</p>}

      <h3>People ({data.users.length})</h3>
      <div className="scroll">
        <table className="stack">
          <thead><tr><th>Email</th><th>Household</th><th>Joined</th><th>Last in</th><th>Actions</th></tr></thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u.id}>
                <td data-l="Email">{u.email}{u.is_admin && ' (admin)'}</td>
                <td data-l="Household">
                  <select aria-label={`Household for ${u.email}`} value={u.family_id ?? ''}
                    onChange={(e) => e.target.value
                      ? void act('admin_move_user', { target: u.id, to_family: e.target.value }, `Moved ${u.email} to ${famName(e.target.value)}.`)
                      : void act('admin_unlink_user', { target: u.id }, `${u.email} removed from their household. They'll pick one on their next visit.`)}>
                    <option value="">No household</option>
                    {data.families.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </td>
                <td data-l="Joined">{date(u.created_at)}</td>
                <td data-l="Last in">{date(u.last_sign_in_at)}</td>
                <td data-l="Actions">
                  {u.is_admin ? '—' : confirm === u.id ? (
                    <span className="row start">
                      <button className="btn danger small" onClick={() => void act('admin_delete_user', { target: u.id }, `Deleted ${u.email}.`)}>Delete account</button>
                      <button className="btn ghost small" onClick={() => setConfirm('')}>Keep</button>
                    </span>
                  ) : (
                    <button className="btn ghost small" onClick={() => setConfirm(u.id)}>Delete…</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Households ({data.families.length})</h3>
      <div className="fam">
        {data.families.map((f) => {
          const logins = data.users.filter((u) => u.family_id === f.id)
          return (
            <article className="ticket plain" key={f.id}>
              <h3>{f.name}</h3>
              <p className="desc">
                Group: {data.circles.find((c) => c.id === f.circle_id)?.name} · People: {f.members.join(', ') || 'none yet'} · Logins: {logins.map((u) => u.email).join(', ') || 'none'}
              </p>
              {confirm === f.id ? (
                <div className="row start">
                  <button className="btn danger small" onClick={() => void act('admin_delete_family', { target: f.id }, `Deleted ${f.name}.`)}>
                    Delete household and its {f.meals} meal{f.meals === 1 ? '' : 's'}
                  </button>
                  <button className="btn ghost small" onClick={() => setConfirm('')}>Keep</button>
                </div>
              ) : (
                <div className="row start"><button className="btn ghost small" onClick={() => setConfirm(f.id)}>Delete household…</button></div>
              )}
            </article>
          )
        })}
      </div>
      <p className="desc">Deleting an account can't be undone. Removing someone from a household keeps their account, and they choose again next time they open the app.</p>
    </div>
  )
}
