import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
    this.setState({ info });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container mx-auto px-4 py-8">
          <div className="alert alert-error">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2" />
              </svg>
              <div>
                <h3 className="font-bold">Something went wrong</h3>
                <div className="text-sm">Check console for details.</div>
              </div>
            </div>
          </div>
          <details className="mt-4 p-3 bg-base-200 rounded">
            <summary className="cursor-pointer">Error details</summary>
            <pre className="text-xs mt-2 whitespace-pre-wrap">{String(this.state.error)}</pre>
            {this.state.info && (
              <pre className="text-xs mt-2 whitespace-pre-wrap text-gray-600">
                {this.state.info.componentStack}
              </pre>
            )}
          </details>
        </div>
      );
    }
    return this.props.children;
  }
}
