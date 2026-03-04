import { useState, useEffect, useCallback } from 'react'

interface Category {
  name: string
  icon: string
  color: string
}

interface Expense {
  id: number
  amount: number
  label: string
  category: string
  day: string
  week_key: string
  created_at?: string
}

interface FormState {
  amount: string
  label: string
  category: string
  day: string
}

const CATEGORIES: Category[] = [
  { name: 'Food',      icon: '🍜', color: '#FF6B6B' },
  { name: 'Transport', icon: '🚌', color: '#4ECDC4' },
  { name: 'Shopping',  icon: '🛍️', color: '#FFE66D' },
  { name: 'Health',    icon: '💊', color: '#A8E6CF' },
  { name: 'Fun',       icon: '🎉', color: '#C3B1E1' },
  { name: 'Bills',     icon: '📋', color: '#FFB347' },
  { name: 'Other',     icon: '📦', color: '#ADB5BD' },
]

const DAYS: string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getWeekKey(): string {
  const now = new Date()
  const day = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(now)
  monday.setDate(diff)
  return monday.toISOString().slice(0, 10)
}

function weekLabel(key: string): string {
  const start = new Date(key)
  const end = new Date(key)
  end.setDate(end.getDate() + 6)
  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
}

const API = '/api'

export default function App() {
  const [weekKey, setWeekKey]     = useState<string>(getWeekKey())
  const [expenses, setExpenses]   = useState<Expense[]>([])
  const [loading, setLoading]     = useState<boolean>(false)
  const [adding, setAdding]       = useState<boolean>(false)
  const [filterCat, setFilterCat] = useState<string | null>(null)
  const [toast, setToast]         = useState<string | null>(null)
  const [form, setForm]           = useState<FormState>({
    amount: '', label: '', category: 'Food',
    day: DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1],
  })

  const showToast = (msg: string): void => {
    setToast(msg)
    setTimeout(() => setToast(null), 1800)
  }

  const fetchExpenses = useCallback(async (): Promise<void> => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/expenses/${weekKey}`)
      const data: Expense[] = await res.json()
      setExpenses(data)
    } catch {
      showToast('Could not reach server')
    } finally {
      setLoading(false)
    }
  }, [weekKey])

  useEffect(() => { fetchExpenses() }, [fetchExpenses])

  const addExpense = async (): Promise<void> => {
    if (!form.amount || isNaN(parseFloat(form.amount))) return
    try {
      const res = await fetch(`${API}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(parseFloat(form.amount).toFixed(2)),
          label: form.label || form.category,
          category: form.category,
          day: form.day,
          week_key: weekKey,
        }),
      })
      const newExp: Expense = await res.json()
      setExpenses(prev => [...prev, newExp])
      setForm(f => ({ ...f, amount: '', label: '' }))
      setAdding(false)
      showToast('Added!')
    } catch {
      showToast('Failed to save')
    }
  }

  const removeExpense = async (id: number): Promise<void> => {
    try {
      await fetch(`${API}/expenses/${id}`, { method: 'DELETE' })
      setExpenses(prev => prev.filter(e => e.id !== id))
    } catch {
      showToast('Failed to delete')
    }
  }

  const filtered   = filterCat ? expenses.filter(e => e.category === filterCat) : expenses
  const totalWeek  = expenses.reduce((s, e) => s + e.amount, 0)
  const byCategory = CATEGORIES.map(c => ({
    ...c, total: expenses.filter(e => e.category === c.name).reduce((s, e) => s + e.amount, 0),
  })).filter(c => c.total > 0)
  const byDay      = DAYS.map(d => ({ day: d, total: expenses.filter(e => e.day === d).reduce((s, e) => s + e.amount, 0) }))
  const maxDay     = Math.max(...byDay.map(d => d.total), 1)
  const isCurrentWk = weekKey === getWeekKey()

  const prevWeek = (): void => {
    const d = new Date(weekKey)
    d.setDate(d.getDate() - 7)
    setWeekKey(d.toISOString().slice(0, 10))
    setFilterCat(null)
  }

  const nextWeek = (): void => {
    const d = new Date(weekKey)
    d.setDate(d.getDate() + 7)
    const next = d.toISOString().slice(0, 10)
    if (next <= getWeekKey()) { setWeekKey(next); setFilterCat(null) }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0F0F13', color: '#F0EDE8' }}>

      {/* Header */}
      <header style={{ background: '#13131A', borderBottom: '1px solid #1E1E2A', padding: '20px 24px 16px', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 520, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px' }}>
              SPENT<span style={{ color: '#FF6B6B' }}>.</span>
            </div>
            <div style={{ fontSize: 11, color: '#666', marginTop: 2, letterSpacing: '0.05em' }}>WEEKLY EXPENSE TRACKER</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 26, fontWeight: 800, color: '#FF6B6B', letterSpacing: '-1px' }}>
              ${totalWeek.toFixed(2)}
            </div>
            <div style={{ fontSize: 11, color: '#666' }}>this week</div>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 520, margin: '0 auto', padding: '20px 16px 100px' }}>

        {/* Week Nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <button onClick={prevWeek} style={{ background: '#1C1C24', color: '#888', width: 34, height: 34, borderRadius: 8, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>←</button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: '#999', letterSpacing: '0.04em' }}>{isCurrentWk ? 'THIS WEEK' : 'WEEK OF'}</div>
            <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>{weekLabel(weekKey)}</div>
          </div>
          <button onClick={nextWeek} style={{ background: isCurrentWk ? '#111' : '#1C1C24', color: isCurrentWk ? '#333' : '#888', width: 34, height: 34, borderRadius: 8, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: isCurrentWk ? 'default' : 'pointer' }}>→</button>
        </div>

        {/* Day Bar Chart */}
        {expenses.length > 0 && (
          <div style={{ background: '#13131A', borderRadius: 14, padding: '16px 16px 12px', marginBottom: 16, border: '1px solid #1E1E2A' }}>
            <div style={{ fontSize: 11, color: '#555', letterSpacing: '0.08em', marginBottom: 12 }}>DAILY BREAKDOWN</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 56 }}>
              {byDay.map(({ day, total }) => (
                <div key={day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{ fontSize: 9, color: total > 0 ? '#FF6B6B' : '#333', fontWeight: 500 }}>
                    {total > 0 ? `$${total < 100 ? total.toFixed(0) : '99+'}` : ''}
                  </div>
                  <div style={{ width: '100%', borderRadius: 4, height: total > 0 ? Math.max(6, (total / maxDay) * 36) : 4, background: total > 0 ? '#FF6B6B' : '#1E1E2A', transition: 'height 0.3s ease' }} />
                  <div style={{ fontSize: 10, color: '#555' }}>{day}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Category Pills */}
        {byCategory.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            <button onClick={() => setFilterCat(null)}
              style={{ padding: '6px 12px', borderRadius: 20, fontSize: 12, background: !filterCat ? '#FF6B6B' : '#1C1C24', color: !filterCat ? '#fff' : '#888' }}>
              All
            </button>
            {byCategory.map(c => (
              <button key={c.name} onClick={() => setFilterCat(filterCat === c.name ? null : c.name)}
                style={{ padding: '6px 12px', borderRadius: 20, fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, background: filterCat === c.name ? c.color + '33' : '#1C1C24', color: filterCat === c.name ? c.color : '#888', border: filterCat === c.name ? `1px solid ${c.color}55` : '1px solid transparent' }}>
                {c.icon} {c.name} <span style={{ color: filterCat === c.name ? c.color : '#666' }}>${c.total.toFixed(0)}</span>
              </button>
            ))}
          </div>
        )}

        {/* Expense List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          {loading && <div style={{ textAlign: 'center', padding: 32, color: '#444', fontSize: 13 }}>Loading…</div>}
          {!loading && filtered.length === 0 && !adding && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#333', fontSize: 13 }}>
              {expenses.length === 0 ? 'No expenses yet — add your first one below' : 'No expenses in this category'}
            </div>
          )}
          {filtered.slice().reverse().map(e => {
            const cat = CATEGORIES.find(c => c.name === e.category) ?? CATEGORIES[6]
            return (
              <div key={e.id} className="expense-row" style={{ background: '#13131A', border: '1px solid #1E1E2A', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: cat.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                  {cat.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.label}</div>
                  <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{e.day} · {e.category}</div>
                </div>
                <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, fontWeight: 700, color: cat.color, flexShrink: 0 }}>
                  ${Number(e.amount).toFixed(2)}
                </div>
                <button onClick={() => removeExpense(e.id)}
                  style={{ background: 'none', color: '#333', fontSize: 16, padding: '2px 6px', borderRadius: 6 }}
                  onMouseEnter={(ev: React.MouseEvent<HTMLButtonElement>) => (ev.currentTarget.style.color = '#FF6B6B')}
                  onMouseLeave={(ev: React.MouseEvent<HTMLButtonElement>) => (ev.currentTarget.style.color = '#333')}>
                  ×
                </button>
              </div>
            )
          })}
        </div>

        {/* Add Form */}
        {adding && (
          <div style={{ background: '#13131A', border: '1px solid #2E2E3A', borderRadius: 14, padding: 16, marginBottom: 12, animation: 'slideIn 0.2s ease' }}>
            <div style={{ fontSize: 11, color: '#555', letterSpacing: '0.08em', marginBottom: 12 }}>NEW EXPENSE</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <input type="number" placeholder="0.00" value={form.amount}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, amount: e.target.value }))}
                onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && addExpense()}
                style={{ width: '40%', fontSize: 18, fontWeight: 500 }} autoFocus />
              <input placeholder="Label (optional)" value={form.label}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, label: e.target.value }))}
                onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && addExpense()}
                style={{ flex: 1 }} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={form.category}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm(f => ({ ...f, category: e.target.value }))}
                style={{ flex: 1 }}>
                {CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
              </select>
              <select value={form.day}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setForm(f => ({ ...f, day: e.target.value }))}
                style={{ width: '30%' }}>
                {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button onClick={addExpense} style={{ flex: 1, background: '#FF6B6B', color: '#fff', borderRadius: 9, padding: 11, fontSize: 13, fontWeight: 500, fontFamily: 'inherit', letterSpacing: '0.04em' }}>
                ADD EXPENSE
              </button>
              <button onClick={() => setAdding(false)} style={{ background: '#1C1C24', color: '#666', borderRadius: 9, padding: '11px 16px', fontSize: 13, fontFamily: 'inherit' }}>
                CANCEL
              </button>
            </div>
          </div>
        )}

        {/* Add Button */}
        {!adding && (
          <button onClick={() => setAdding(true)}
            style={{ width: '100%', background: '#1C1C24', border: '1.5px dashed #2E2E3A', color: '#555', borderRadius: 12, padding: 14, fontSize: 13, fontFamily: 'inherit', letterSpacing: '0.06em' }}
            onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.style.borderColor = '#FF6B6B'; e.currentTarget.style.color = '#FF6B6B' }}
            onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.style.borderColor = '#2E2E3A'; e.currentTarget.style.color = '#555' }}>
            + ADD EXPENSE
          </button>
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className="toast" style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#FF6B6B', color: '#fff', padding: '10px 20px', borderRadius: 20, fontSize: 13, fontWeight: 500, zIndex: 200, pointerEvents: 'none' }}>
          {toast}
        </div>
      )}
    </div>
  )
}