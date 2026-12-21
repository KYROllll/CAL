import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

/**
 * Shows the error message instead of a blank white screen if rendering fails.
 */
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App render failed:', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div
        role="alert"
        style={{
          margin: '2rem auto',
          maxWidth: 640,
          padding: '1.25rem',
          background: '#12162a',
          color: '#fecdd3',
          border: '3px solid #f43f5e',
          boxShadow: '6px 6px 0 0 #03040a',
          fontFamily: 'monospace',
          fontSize: 16,
          lineHeight: 1.5,
          wordBreak: 'break-word',
        }}
      >
        <p style={{ margin: '0 0 0.75rem', fontWeight: 700, color: '#facc15' }}>
          SHRED QUEST hit an error.
        </p>
        <p style={{ margin: '0 0 0.75rem' }}>{error.message}</p>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          style={{
            padding: '0.5rem 0.9rem',
            background: '#facc15',
            color: '#111318',
            border: '3px solid #ffe066',
            boxShadow: '3px 3px 0 0 #03040a',
            fontFamily: 'monospace',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
      </div>
    )
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
