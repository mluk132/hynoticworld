import { useState } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'https://hynoticworld.fly.dev'

function App() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [message, setMessage] = useState('')
  const [token, setToken] = useState(localStorage.getItem('token') || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register'
      const body = isLogin 
        ? { email, password }
        : { email, password, first_name: firstName, last_name: lastName }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })

      const data = await response.json()

      if (response.ok) {
        setMessage(`Success! ${data.message}`)
        if (data.token) {
          setToken(data.token)
          localStorage.setItem('token', data.token)
        }
      } else {
        setMessage(`Error: ${data.error || 'Something went wrong'}`)
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Network error'}`)
    }
  }

  const handleLogout = () => {
    setToken('')
    localStorage.removeItem('token')
    setMessage('Logged out successfully')
  }

  if (token) {
    return (
      <div className="container">
        <h1>🎺 Hypnotic World</h1>
        <div className="card">
          <h2>Welcome!</h2>
          <p>You are logged in.</p>
          <button onClick={handleLogout} className="button">Logout</button>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>🎺 Hypnotic World</h1>
      <div className="card">
        <h2>{isLogin ? 'Login' : 'Sign Up'}</h2>
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <input
                type="text"
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </>
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="button">
            {isLogin ? 'Login' : 'Sign Up'}
          </button>
        </form>
        <p className="toggle">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setIsLogin(!isLogin)} className="link-button">
            {isLogin ? 'Sign Up' : 'Login'}
          </button>
        </p>
        {message && <p className={message.startsWith('Success') ? 'success' : 'error'}>{message}</p>}
      </div>
    </div>
  )
}

export default App
