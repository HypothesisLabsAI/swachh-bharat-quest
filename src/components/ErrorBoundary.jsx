import { Component } from 'react'

// Lightweight React Error Boundary protecting lazy-loaded chunks & unexpected runtime errors.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-8 max-w-md rounded-3xl border-[3px] border-ink bg-white p-6 text-center shadow-[5px_5px_0_#1F2A24]">
          <p className="text-lg font-black text-emerald-india">
            Oops! Part of the app failed to load.
          </p>
          <p className="mt-2 text-xs font-semibold text-ink/75">
            This usually happens after a new game update or brief offline hiccup. Reload to grab the latest version.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="sbq-btn-juice mt-4 cursor-pointer rounded-xl border-2 border-ink bg-saffron px-5 py-2 text-xs font-black uppercase text-ink shadow-[3px_3px_0_#111]"
          >
            Reload Game ↻
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary
