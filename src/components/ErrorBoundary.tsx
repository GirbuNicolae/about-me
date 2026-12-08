import { Component, type ReactNode } from 'react'

/** Shows `fallback` instead of crashing the whole page when a child (e.g. the 3D world) fails. */
export class ErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('Part of the page failed, showing its fallback instead.', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
