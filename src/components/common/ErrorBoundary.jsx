import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

// Wraps the routed page content. Without this, any render-time exception in a
// single page (a bad chart value, an unexpected task shape, etc.) unmounts the
// ENTIRE React tree with nothing left on screen — the app looks "frozen" and
// switching tabs does nothing because the tree that owned those click handlers
// is gone. Catching it here means only the current page shows a recoverable
// error card while the sidebar, title bar and the rest of the app stay alive.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('TaskFlow: caught render error', error, info);
  }

  componentDidUpdate(prevProps) {
    // Reset automatically when the user navigates to a different page/key so
    // they aren't stuck on the error card after leaving the page that broke.
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      if (this.props.fullScreen) {
        return (
          <div className="h-screen w-screen flex flex-col items-center justify-center text-center bg-base-950 px-8">
            <div className="w-16 h-16 rounded-2xl bg-danger/15 flex items-center justify-center mb-4">
              <AlertTriangle size={28} className="text-danger" />
            </div>
            <h2 className="font-display font-bold text-xl mb-1">TaskFlow hit a snag</h2>
            <p className="text-white/50 text-sm mb-5 max-w-sm">
              Something went wrong and the window needs a fresh start. Your data is saved locally and nothing here was lost.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-400 text-sm font-medium shadow-glow"
            >
              <RotateCcw size={14} /> Reload TaskFlow
            </button>
          </div>
        );
      }
      return (
        <div className="p-8 max-w-lg mx-auto flex flex-col items-center text-center mt-16">
          <div className="w-14 h-14 rounded-2xl bg-danger/15 flex items-center justify-center mb-4">
            <AlertTriangle size={24} className="text-danger" />
          </div>
          <h2 className="font-display font-bold text-lg mb-1">This view hit a snag</h2>
          <p className="text-white/50 text-sm mb-5">
            Something went wrong rendering this page. The rest of TaskFlow is still running — you can try again or switch to another tab.
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-400 text-sm font-medium shadow-glow"
          >
            <RotateCcw size={14} /> Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
