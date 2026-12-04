import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from './States'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111318] p-6 flex items-center justify-center">
          <div className="w-full max-w-lg">
            <ErrorState
              title="Something went wrong"
              message={this.state.errorMessage}
              onRetry={this.handleReset}
            />
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
