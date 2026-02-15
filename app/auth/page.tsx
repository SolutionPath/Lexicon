'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AuthPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    })

    if (res.ok) {
      router.push('/')
      router.refresh()
    } else {
      setError('Invalid password')
      setPassword('')
    }
  }

  return (
    <div style={{
      background: '#0d0d1a',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{
        background: 'rgba(255,255,255,.05)',
        border: '1px solid rgba(255,255,255,.1)',
        borderRadius: 16,
        padding: 32,
        width: '90%',
        maxWidth: 340,
        textAlign: 'center'
      }}>
        <div style={{
          fontSize: 32,
          fontWeight: 900,
          background: 'linear-gradient(135deg, #c084fc, #67e8f9)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: 4,
          marginBottom: 24
        }}>
          LEXICON
        </div>
        
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoFocus
            style={{
              width: '100%',
              padding: '12px 16px',
              fontSize: 14,
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,.2)',
              background: 'rgba(255,255,255,.08)',
              color: '#fff',
              marginBottom: 12,
              boxSizing: 'border-box',
              outline: 'none'
            }}
          />
          
          {error && (
            <div style={{
              color: '#fca5a5',
              fontSize: 13,
              marginBottom: 12
            }}>
              {error}
            </div>
          )}
          
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '12px 24px',
              fontSize: 14,
              fontWeight: 700,
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, #c084fc, #67e8f9)',
              color: '#0d0d1a',
              cursor: 'pointer'
            }}
          >
            Enter
          </button>
        </form>
      </div>
    </div>
  )
}
