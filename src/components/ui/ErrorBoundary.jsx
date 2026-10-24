import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Keep diagnostics available to developers without exposing internals in the UI.
    console.error('FlowForge UI rendering error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: 24,
            background: '#f5f7fc',
            color: '#182238',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <section style={{ width: '100%', maxWidth: 460, textAlign: 'center' }}>
            <div aria-hidden="true" style={{ fontSize: 42, marginBottom: 12 }}>⚠️</div>
            <h1 style={{ fontSize: 24, fontWeight: 750, margin: '0 0 10px' }}>
              FlowForge hit an unexpected error
            </h1>
            <p style={{ color: '#64708a', lineHeight: 1.7, margin: '0 0 22px' }}>
              Your saved workspace has not intentionally been reset. Reload the app to try again.
              If this keeps happening, check the browser console for details.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                border: 0,
                borderRadius: 10,
                background: '#405bd3',
                color: '#fff',
                padding: '12px 18px',
                fontWeight: 650,
                cursor: 'pointer',
              }}
            >
              Reload FlowForge
            </button>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}
