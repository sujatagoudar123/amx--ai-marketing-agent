import { useState, useCallback, useRef, useEffect } from 'react'

/* ─── Constants ─── */
const AGENT_ORDER = [
  'content', 'conversion', 'seo', 'competitive',
  'brand', 'pr_media', 'social_proof', 'demand_gen',
  'thought_leadership', 'growth_strategy'
]

const GRADE_COLOR = {
  'A': '#4ade80', 'A-': '#86efac',
  'B+': '#a3e635', 'B': '#bef264', 'B-': '#d9f99d',
  'C+': '#fbbf24', 'C': '#fcd34d', 'C-': '#fde68a',
  'D+': '#fb923c', 'D': '#f87171',
  'N/A': '#5c5a57'
}

const SCORE_COLOR = (s) => {
  if (s >= 80) return '#4ade80'
  if (s >= 70) return '#a3e635'
  if (s >= 60) return '#fbbf24'
  if (s >= 50) return '#fb923c'
  return '#f87171'
}

/* ─── API ─── */
async function runAudit(url) {
  const base = import.meta.env.DEV ? 'http://localhost:5000' : ''
  const res = await fetch(`${base}/api/audit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Server error ${res.status}`)
  }
  return res.json()
}

/* ─── ScoreRing ─── */
function ScoreRing({ score, size = 120, strokeWidth = 8 }) {
  const r = (size - strokeWidth * 2) / 2
  const circ = 2 * Math.PI * r
  const [animated, setAnimated] = useState(0)

  useEffect(() => {
    let start = null
    const duration = 1200
    const target = score
    const step = (ts) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const ease = 1 - Math.pow(1 - progress, 3)
      setAnimated(Math.round(ease * target))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [score])

  const offset = circ - (animated / 100) * circ
  const color = SCORE_COLOR(score)

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.05s linear', filter: `drop-shadow(0 0 6px ${color}66)` }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{
          fontFamily: 'var(--font-display)', fontWeight: 800,
          fontSize: size * 0.22, color, lineHeight: 1,
          textShadow: `0 0 20px ${color}66`
        }}>{animated}</span>
        <span style={{ fontSize: size * 0.11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>/100</span>
      </div>
    </div>
  )
}

/* ─── GradeTag ─── */
function GradeTag({ grade, large }) {
  const color = GRADE_COLOR[grade] || '#5c5a57'
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: large ? '4px 14px' : '2px 9px',
      borderRadius: '4px',
      background: `${color}15`,
      border: `1px solid ${color}40`,
      color,
      fontFamily: 'var(--font-mono)',
      fontWeight: 600,
      fontSize: large ? '14px' : '11px',
      letterSpacing: '0.04em',
    }}>{grade}</span>
  )
}

/* ─── MiniBar ─── */
function MiniBar({ score }) {
  const color = SCORE_COLOR(score)
  return (
    <div style={{
      height: '3px', background: 'var(--bg-4)',
      borderRadius: '2px', overflow: 'hidden', marginTop: '6px',
      width: '100%',
    }}>
      <div style={{
        height: '100%', borderRadius: '2px',
        background: color,
        width: `${score}%`,
        transition: 'width 1s cubic-bezier(0.4,0,0.2,1)',
        boxShadow: `0 0 6px ${color}80`,
      }} />
    </div>
  )
}

/* ─── AgentCard ─── */
function AgentCard({ agentKey, data, index }) {
  const [expanded, setExpanded] = useState(false)
  const color = SCORE_COLOR(data.score)

  return (
    <div
      className={`animate-fade-up animate-fade-up-delay-${Math.min(index + 1, 5)}`}
      style={{
        background: 'var(--bg-2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        transition: 'border-color 0.2s',
        cursor: 'pointer',
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      {/* Header */}
      <div
        onClick={() => setExpanded(x => !x)}
        style={{
          padding: '20px 24px',
          display: 'flex', alignItems: 'center', gap: '16px',
        }}
      >
        <div style={{
          width: '40px', height: '40px', borderRadius: '10px',
          background: `${color}10`,
          border: `1px solid ${color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '20px', flexShrink: 0,
        }}>
          {data.icon || '📊'}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <span style={{
              fontFamily: 'var(--font-display)', fontWeight: 700,
              fontSize: '15px', color: 'var(--text)',
            }}>{data.agent}</span>
            <GradeTag grade={data.grade} />
          </div>
          <p style={{
            color: 'var(--text-2)', fontSize: '13px', lineHeight: '1.4',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>{data.summary}</p>
          <MiniBar score={data.score} />
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontWeight: 800,
            fontSize: '28px', color, lineHeight: 1,
            textShadow: `0 0 16px ${color}50`,
          }}>{data.score}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>/100</div>
        </div>
        <div style={{
          color: 'var(--text-3)', fontSize: '18px',
          transform: expanded ? 'rotate(180deg)' : 'none',
          transition: 'transform 0.3s ease',
          marginLeft: '8px',
        }}>▾</div>
      </div>

      {/* Expanded */}
      {expanded && (
        <div style={{
          borderTop: '1px solid var(--border)',
          padding: '20px 24px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '20px',
          animation: 'fadeIn 0.25s ease',
        }}>
          {/* Strengths */}
          {data.strengths?.length > 0 && (
            <div>
              <div style={{
                fontSize: '11px', fontFamily: 'var(--font-mono)',
                color: 'var(--green)', letterSpacing: '0.08em',
                marginBottom: '10px', fontWeight: 600,
              }}>✓ STRENGTHS</div>
              <ul style={{ listStyle: 'none' }}>
                {data.strengths.map((s, i) => (
                  <li key={i} style={{
                    fontSize: '13px', color: 'var(--text-2)',
                    padding: '5px 0', borderBottom: '1px solid var(--border)',
                    display: 'flex', gap: '8px',
                  }}>
                    <span style={{ color: 'var(--green)', flexShrink: 0 }}>+</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Improvements */}
          {data.improvements?.length > 0 && (
            <div>
              <div style={{
                fontSize: '11px', fontFamily: 'var(--font-mono)',
                color: 'var(--red)', letterSpacing: '0.08em',
                marginBottom: '10px', fontWeight: 600,
              }}>↑ IMPROVEMENTS</div>
              <ul style={{ listStyle: 'none' }}>
                {data.improvements.map((s, i) => (
                  <li key={i} style={{
                    fontSize: '13px', color: 'var(--text-2)',
                    padding: '5px 0', borderBottom: '1px solid var(--border)',
                    display: 'flex', gap: '8px',
                  }}>
                    <span style={{ color: 'var(--red)', flexShrink: 0 }}>!</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quick Wins */}
          {data.quick_wins?.length > 0 && (
            <div>
              <div style={{
                fontSize: '11px', fontFamily: 'var(--font-mono)',
                color: 'var(--accent)', letterSpacing: '0.08em',
                marginBottom: '10px', fontWeight: 600,
              }}>⚡ QUICK WINS</div>
              <ul style={{ listStyle: 'none' }}>
                {data.quick_wins.map((s, i) => (
                  <li key={i} style={{
                    fontSize: '13px', color: 'var(--text-2)',
                    padding: '5px 0', borderBottom: '1px solid var(--border)',
                    display: 'flex', gap: '8px',
                  }}>
                    <span style={{ color: 'var(--accent)', flexShrink: 0 }}>→</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Extra insight (varies per agent) */}
          {(data.pr_angle || data.top_story_angle || data.competitive_gap ||
            data.authority_gap || data.funnel_gap || data.growth_lever ||
            data.positioning_opportunity || data.revenue_impact ||
            data.top_keyword_opportunity || data.brand_archetype) && (
            <div style={{
              gridColumn: '1 / -1',
              background: `${color}08`,
              border: `1px solid ${color}25`,
              borderRadius: 'var(--radius)',
              padding: '14px 16px',
            }}>
              <div style={{
                fontSize: '11px', fontFamily: 'var(--font-mono)',
                color, letterSpacing: '0.08em', marginBottom: '6px', fontWeight: 600,
              }}>◈ KEY INSIGHT</div>
              <p style={{ fontSize: '13px', color: 'var(--text)', lineHeight: '1.6' }}>
                {data.pr_angle || data.top_story_angle || data.competitive_gap ||
                  data.authority_gap || data.funnel_gap || data.growth_lever ||
                  data.positioning_opportunity || data.revenue_impact ||
                  data.top_keyword_opportunity || data.brand_archetype}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ─── Overall Summary Panel ─── */
function SummaryPanel({ result }) {
  const sorted = AGENT_ORDER
    .filter(k => result.agents[k])
    .map(k => ({ key: k, ...result.agents[k] }))
    .sort((a, b) => b.score - a.score)

  const top3 = sorted.slice(0, 3)
  const bottom3 = sorted.slice(-3).reverse()

  return (
    <div
      className="animate-fade-up"
      style={{
        background: 'var(--bg-2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: '32px',
        marginBottom: '24px',
      }}
    >
      {/* Top row */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '32px',
        alignItems: 'center', marginBottom: '32px',
      }}>
        <div>
          <ScoreRing score={result.overall_score} size={140} strokeWidth={9} />
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{
            fontSize: '11px', fontFamily: 'var(--font-mono)',
            color: 'var(--text-3)', letterSpacing: '0.1em', marginBottom: '8px',
          }}>OVERALL MARKETING HEALTH</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <span style={{
              fontFamily: 'var(--font-display)', fontWeight: 800,
              fontSize: '42px', color: 'var(--text)', lineHeight: 1,
            }}>{result.overall_grade}</span>
            <div>
              <div style={{ fontSize: '13px', color: 'var(--text-2)' }}>
                {result.url.replace(/^https?:\/\//, '')}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
                {result.agent_count} agents · {result.duration_seconds}s ·{' '}
                {result.cached ? '⚡ cached' : '🔄 fresh'}
              </div>
            </div>
          </div>
          <div style={{
            fontSize: '13px', color: 'var(--text-2)',
            lineHeight: '1.6', maxWidth: '480px',
          }}>
            Scored across 10 specialist dimensions by Claude AI.
            Overall performance is {result.overall_score >= 70 ? 'above' : result.overall_score >= 55 ? 'near' : 'below'} industry baseline.
          </div>
        </div>

        {/* Mini score grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '8px', minWidth: '280px',
        }}>
          {AGENT_ORDER.filter(k => result.agents[k]).map(k => {
            const ag = result.agents[k]
            const c = SCORE_COLOR(ag.score)
            return (
              <div key={k} style={{
                background: `${c}08`,
                border: `1px solid ${c}25`,
                borderRadius: '6px',
                padding: '8px 6px',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: '18px', marginBottom: '2px' }}>{ag.icon}</div>
                <div style={{
                  fontFamily: 'var(--font-mono)', fontWeight: 700,
                  fontSize: '15px', color: c,
                }}>{ag.score}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Best / Worst */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div style={{
          background: 'var(--green-bg)', border: '1px solid rgba(74,222,128,0.15)',
          borderRadius: 'var(--radius)', padding: '16px',
        }}>
          <div style={{
            fontSize: '11px', fontFamily: 'var(--font-mono)',
            color: 'var(--green)', letterSpacing: '0.08em', marginBottom: '10px',
          }}>▲ STRONGEST AREAS</div>
          {top3.map(a => (
            <div key={a.key} style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', padding: '5px 0',
              borderBottom: '1px solid rgba(74,222,128,0.1)',
              fontSize: '13px',
            }}>
              <span style={{ color: 'var(--text-2)' }}>{a.icon} {a.agent}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--green)', fontWeight: 600 }}>{a.score}</span>
            </div>
          ))}
        </div>
        <div style={{
          background: 'var(--amber-bg)', border: '1px solid rgba(251,191,36,0.15)',
          borderRadius: 'var(--radius)', padding: '16px',
        }}>
          <div style={{
            fontSize: '11px', fontFamily: 'var(--font-mono)',
            color: 'var(--amber)', letterSpacing: '0.08em', marginBottom: '10px',
          }}>↓ FOCUS AREAS</div>
          {bottom3.map(a => (
            <div key={a.key} style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', padding: '5px 0',
              borderBottom: '1px solid rgba(251,191,36,0.1)',
              fontSize: '13px',
            }}>
              <span style={{ color: 'var(--text-2)' }}>{a.icon} {a.agent}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--amber)', fontWeight: 600 }}>{a.score}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─── Loading State ─── */
function LoadingScreen({ url }) {
  const agents = [
    { icon: '✍️', name: 'Content & Messaging' },
    { icon: '🎯', name: 'Conversion & UX' },
    { icon: '🔍', name: 'SEO & Discoverability' },
    { icon: '⚔️', name: 'Competitive Positioning' },
    { icon: '🏆', name: 'Brand & Trust' },
    { icon: '📰', name: 'PR & Media Readiness' },
    { icon: '⭐', name: 'Social Proof & Authority' },
    { icon: '📈', name: 'Demand Generation' },
    { icon: '💡', name: 'Thought Leadership' },
    { icon: '🚀', name: 'Growth & Partnerships' },
  ]

  const [activeIdx, setActiveIdx] = useState(0)
  const [completed, setCompleted] = useState([])

  useEffect(() => {
    const total = agents.length
    let current = 0
    const interval = setInterval(() => {
      if (current < total - 1) {
        setCompleted(prev => [...prev, current])
        current++
        setActiveIdx(current)
      }
    }, 2200)
    return () => clearInterval(interval)
  }, [])

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '60px 20px', textAlign: 'center',
      minHeight: '500px',
    }}>
      {/* Spinner */}
      <div style={{
        width: '64px', height: '64px', borderRadius: '50%',
        border: '2px solid var(--bg-4)',
        borderTop: '2px solid var(--accent)',
        animation: 'spin 1s linear infinite',
        marginBottom: '32px',
      }} />

      <div style={{
        fontSize: '11px', fontFamily: 'var(--font-mono)',
        color: 'var(--text-3)', letterSpacing: '0.12em', marginBottom: '8px',
      }}>DEPLOYING 10 AI AGENTS →</div>

      <div style={{
        fontFamily: 'var(--font-display)', fontWeight: 700,
        fontSize: '22px', color: 'var(--text)', marginBottom: '8px',
      }}>
        Auditing {url.replace(/^https?:\/\//, '')}
      </div>

      <div style={{
        fontSize: '13px', color: 'var(--text-3)', marginBottom: '40px',
      }}>This usually takes 20–40 seconds</div>

      {/* Agent list */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '8px', width: '100%', maxWidth: '480px',
      }}>
        {agents.map((ag, i) => {
          const isDone = completed.includes(i)
          const isActive = activeIdx === i
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '10px 14px',
              background: isDone ? 'rgba(74,222,128,0.06)' : isActive ? 'var(--accent-glow)' : 'var(--bg-2)',
              border: `1px solid ${isDone ? 'rgba(74,222,128,0.2)' : isActive ? 'rgba(245,166,35,0.3)' : 'var(--border)'}`,
              borderRadius: 'var(--radius)',
              transition: 'all 0.4s ease',
            }}>
              <span style={{ fontSize: '16px' }}>{ag.icon}</span>
              <span style={{
                fontSize: '12px',
                color: isDone ? 'var(--green)' : isActive ? 'var(--accent)' : 'var(--text-3)',
                fontFamily: 'var(--font-body)',
                fontWeight: isActive ? 500 : 400,
              }}>{ag.name}</span>
              {isDone && <span style={{ marginLeft: 'auto', color: 'var(--green)', fontSize: '12px' }}>✓</span>}
              {isActive && (
                <span style={{
                  marginLeft: 'auto',
                  width: '6px', height: '6px', borderRadius: '50%',
                  background: 'var(--accent)',
                  animation: 'pulse-ring 1s ease-out infinite',
                  display: 'inline-block',
                }} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Hero / Input ─── */
function Hero({ onSubmit, loading }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef()

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) { setError('Enter a website URL'); return }
    setError('')
    onSubmit(trimmed)
  }

  // Example URLs
  const examples = ['stripe.com', 'notion.so', 'linear.app', 'figma.com']

  return (
    <div style={{
      textAlign: 'center', padding: '80px 20px 60px',
      maxWidth: '680px', margin: '0 auto',
    }}>
      {/* Badge */}
      <div
        className="animate-fade-up"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          padding: '6px 14px', borderRadius: '999px',
          background: 'var(--accent-glow)',
          border: '1px solid rgba(245,166,35,0.3)',
          marginBottom: '28px', fontSize: '12px',
          fontFamily: 'var(--font-mono)', color: 'var(--accent)',
          letterSpacing: '0.06em',
        }}
      >
        <span style={{
          width: '6px', height: '6px', borderRadius: '50%',
          background: 'var(--accent)', display: 'inline-block',
          boxShadow: '0 0 8px var(--accent)',
        }} />
        10 SPECIALIST AI AGENTS · POWERED BY CLAUDE OPUS
      </div>

      {/* Headline */}
      <h1
        className="animate-fade-up animate-fade-up-delay-1"
        style={{
          fontFamily: 'var(--font-display)', fontWeight: 800,
          fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: '1.1',
          letterSpacing: '-0.02em',
          marginBottom: '20px',
          background: 'linear-gradient(135deg, #f0ede8 0%, #a09d98 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}
      >
        The PR Agency's<br />
        <span style={{
          background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>AI Marketing Audit</span>
      </h1>

      <p
        className="animate-fade-up animate-fade-up-delay-2"
        style={{
          fontSize: '16px', color: 'var(--text-2)', lineHeight: '1.7',
          marginBottom: '40px', maxWidth: '520px', margin: '0 auto 40px',
        }}
      >
        Drop any website URL. Get a boardroom-ready audit across content,
        SEO, PR readiness, brand, competitive positioning, and 5 more dimensions — in under a minute.
      </p>

      {/* Input */}
      <form
        className="animate-fade-up animate-fade-up-delay-3"
        onSubmit={handleSubmit}
        style={{ marginBottom: '20px' }}
      >
        <div style={{
          display: 'flex', gap: '0',
          background: 'var(--bg-2)',
          border: `1px solid ${error ? 'var(--red)' : 'var(--border-bright)'}`,
          borderRadius: 'var(--radius-lg)',
          padding: '6px',
          boxShadow: '0 0 0 1px transparent',
          transition: 'border-color 0.2s, box-shadow 0.2s',
        }}
          onFocus={() => { }}
        >
          <input
            ref={inputRef}
            type="text"
            value={url}
            onChange={e => { setUrl(e.target.value); setError('') }}
            placeholder="Enter website URL — e.g. apple.com"
            disabled={loading}
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              padding: '12px 16px', fontSize: '15px',
              color: 'var(--text)', fontFamily: 'var(--font-body)',
              '::placeholder': { color: 'var(--text-3)' },
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '12px 24px',
              background: loading ? 'var(--bg-4)' : 'var(--accent)',
              color: loading ? 'var(--text-3)' : '#0a0a0b',
              border: 'none', borderRadius: '8px',
              fontFamily: 'var(--font-display)', fontWeight: 700,
              fontSize: '14px', cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s', whiteSpace: 'nowrap',
              letterSpacing: '0.02em',
            }}
          >
            {loading ? 'Analysing…' : 'Run Audit →'}
          </button>
        </div>
        {error && (
          <div style={{
            marginTop: '8px', fontSize: '13px',
            color: 'var(--red)', textAlign: 'left', paddingLeft: '4px',
          }}>{error}</div>
        )}
      </form>

      {/* Examples */}
      <div
        className="animate-fade-up animate-fade-up-delay-4"
        style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}
      >
        <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>Try:</span>
        {examples.map(ex => (
          <button
            key={ex}
            onClick={() => { setUrl(ex); inputRef.current?.focus() }}
            style={{
              background: 'none', border: '1px solid var(--border)',
              borderRadius: '999px', padding: '3px 12px',
              fontSize: '12px', color: 'var(--text-2)',
              cursor: 'pointer', fontFamily: 'var(--font-mono)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--accent)' }}
            onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-2)' }}
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ─── Agent Capabilities Grid ─── */
function CapabilitiesGrid() {
  const items = [
    { icon: '✍️', title: 'Content & Messaging', desc: 'Headline clarity, value prop, CTAs, narrative arc' },
    { icon: '🎯', title: 'Conversion & UX', desc: 'Friction points, trust signals, UX flow analysis' },
    { icon: '🔍', title: 'SEO & Discoverability', desc: 'Meta tags, content depth, keyword opportunities' },
    { icon: '⚔️', title: 'Competitive Positioning', desc: 'Differentiators, market gaps, messaging vs rivals' },
    { icon: '🏆', title: 'Brand & Trust', desc: 'Identity, voice, testimonials, premium positioning' },
    { icon: '📰', title: 'PR & Media Readiness', desc: 'Newsroom quality, story angles, press assets' },
    { icon: '⭐', title: 'Social Proof & Authority', desc: 'Case studies, endorsements, credibility signals' },
    { icon: '📈', title: 'Demand Generation', desc: 'Lead magnets, nurture paths, funnel gaps' },
    { icon: '💡', title: 'Thought Leadership', desc: 'Content strategy, founder brand, category authority' },
    { icon: '🚀', title: 'Growth & Partnerships', desc: 'Channel mix, PLG signals, partnership potential' },
  ]

  return (
    <div style={{ padding: '0 0 80px', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{
        textAlign: 'center', marginBottom: '40px',
      }}>
        <div style={{
          fontSize: '11px', fontFamily: 'var(--font-mono)',
          color: 'var(--text-3)', letterSpacing: '0.1em', marginBottom: '10px',
        }}>AUDIT DIMENSIONS</div>
        <h2 style={{
          fontFamily: 'var(--font-display)', fontWeight: 700,
          fontSize: '24px', color: 'var(--text)',
        }}>10 specialist agents. One complete picture.</h2>
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '12px',
      }}>
        {items.map((item, i) => (
          <div
            key={i}
            className={`animate-fade-up animate-fade-up-delay-${Math.min(i + 1, 5)}`}
            style={{
              background: 'var(--bg-2)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '20px',
              transition: 'border-color 0.2s, transform 0.2s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--border-bright)'
              e.currentTarget.style.transform = 'translateY(-2px)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.transform = 'none'
            }}
          >
            <div style={{ fontSize: '24px', marginBottom: '10px' }}>{item.icon}</div>
            <div style={{
              fontFamily: 'var(--font-display)', fontWeight: 700,
              fontSize: '13px', color: 'var(--text)', marginBottom: '6px',
            }}>{item.title}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-3)', lineHeight: '1.5' }}>{item.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Nav ─── */
function Nav({ onReset }) {
  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(10,10,11,0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
    }}>
      <div style={{
        maxWidth: '960px', margin: '0 auto',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
        height: '60px',
      }}>
        <button
          onClick={onReset}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}
        >
          <div style={{
            width: '28px', height: '28px', borderRadius: '8px',
            background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '14px', fontWeight: 800, color: '#0a0a0b',
            fontFamily: 'var(--font-display)',
          }}>A</div>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 700,
            fontSize: '16px', color: 'var(--text)', letterSpacing: '-0.01em',
          }}>AlphaMetricX</span>
        </button>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          fontSize: '12px', color: 'var(--text-3)', fontFamily: 'var(--font-mono)',
        }}>
          <span style={{
            width: '6px', height: '6px', borderRadius: '50%',
            background: 'var(--green)', display: 'inline-block',
            boxShadow: '0 0 8px var(--green)',
          }} />
          10 AGENTS LIVE
        </div>
      </div>
    </nav>
  )
}

/* ─── App ─── */
export default function App() {
  const [state, setState] = useState('idle') // idle | loading | results | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [auditUrl, setAuditUrl] = useState('')
  const resultRef = useRef()

  const handleSubmit = useCallback(async (url) => {
    setAuditUrl(url)
    setState('loading')
    setError('')
    try {
      const data = await runAudit(url)
      setResult(data)
      setState('results')
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err) {
      setError(err.message || 'Audit failed. Please try again.')
      setState('error')
    }
  }, [])

  const handleReset = useCallback(() => {
    setState('idle')
    setResult(null)
    setError('')
    setAuditUrl('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return (
    <div style={{ minHeight: '100vh' }}>
      <Nav onReset={handleReset} />

      {/* Background grid */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: -1,
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)
        `,
        backgroundSize: '48px 48px',
        maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 0%, transparent 80%)',
      }} />

      {/* Glow */}
      <div style={{
        position: 'fixed', top: '-200px', left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '400px', zIndex: -1,
        background: 'radial-gradient(ellipse at center, rgba(245,166,35,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '0 24px' }}>
        {/* Always show hero if not in results */}
        {state !== 'results' && (
          <Hero onSubmit={handleSubmit} loading={state === 'loading'} />
        )}

        {/* Loading */}
        {state === 'loading' && <LoadingScreen url={auditUrl} />}

        {/* Error */}
        {state === 'error' && (
          <div
            className="animate-fade-up"
            style={{
              background: 'var(--red-bg)',
              border: '1px solid rgba(248,113,113,0.25)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              marginBottom: '32px',
              display: 'flex', alignItems: 'center', gap: '16px',
            }}
          >
            <span style={{ fontSize: '24px' }}>⚠️</span>
            <div>
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 700,
                fontSize: '15px', color: 'var(--red)', marginBottom: '4px',
              }}>Audit failed</div>
              <div style={{ fontSize: '13px', color: 'var(--text-2)' }}>{error}</div>
            </div>
            <button
              onClick={handleReset}
              style={{
                marginLeft: 'auto', padding: '8px 16px',
                background: 'var(--bg-4)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', color: 'var(--text)',
                fontSize: '13px', cursor: 'pointer', fontFamily: 'var(--font-body)',
              }}
            >Try again</button>
          </div>
        )}

        {/* Results */}
        {state === 'results' && result && (
          <div ref={resultRef} style={{ paddingTop: '40px' }}>
            {/* New audit button */}
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', marginBottom: '24px',
            }}>
              <div>
                <div style={{
                  fontSize: '11px', fontFamily: 'var(--font-mono)',
                  color: 'var(--text-3)', letterSpacing: '0.1em', marginBottom: '4px',
                }}>AUDIT COMPLETE</div>
                <h2 style={{
                  fontFamily: 'var(--font-display)', fontWeight: 700,
                  fontSize: '22px', color: 'var(--text)',
                }}>
                  {result.url.replace(/^https?:\/\//, '')}
                </h2>
              </div>
              <button
                onClick={handleReset}
                style={{
                  padding: '10px 20px',
                  background: 'var(--bg-2)', border: '1px solid var(--border-bright)',
                  borderRadius: 'var(--radius)', color: 'var(--text)',
                  fontSize: '13px', cursor: 'pointer',
                  fontFamily: 'var(--font-display)', fontWeight: 600,
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => e.target.style.background = 'var(--bg-3)'}
                onMouseLeave={e => e.target.style.background = 'var(--bg-2)'}
              >
                + New Audit
              </button>
            </div>

            <SummaryPanel result={result} />

            <div style={{
              fontSize: '11px', fontFamily: 'var(--font-mono)',
              color: 'var(--text-3)', letterSpacing: '0.1em',
              marginBottom: '16px',
            }}>DETAILED BREAKDOWN — CLICK ANY CARD TO EXPAND</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '60px' }}>
              {AGENT_ORDER
                .filter(k => result.agents[k])
                .map((k, i) => (
                  <AgentCard key={k} agentKey={k} data={result.agents[k]} index={i} />
                ))}
            </div>

            {/* Footer note */}
            <div style={{
              textAlign: 'center', padding: '24px 0 60px',
              borderTop: '1px solid var(--border)',
            }}>
              <div style={{
                fontSize: '12px', color: 'var(--text-3)',
                fontFamily: 'var(--font-mono)', marginBottom: '6px',
              }}>
                Powered by Claude Opus · AlphaMetricX
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-3)' }}>
                Analysed {result.url} in {result.duration_seconds}s on {new Date(result.analysed_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        )}

        {/* Show capabilities grid on idle */}
        {state === 'idle' && <CapabilitiesGrid />}
      </main>
    </div>
  )
}
