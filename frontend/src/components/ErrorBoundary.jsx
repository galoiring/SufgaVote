import { Component } from 'react';

/** Last line of defence: never leave guests staring at a blank screen. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI crashed:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const he = (document.documentElement.lang || 'he') === 'he';
    return (
      <div className="min-h-[100dvh] grid place-items-center p-6 text-center sprinkles">
        <div className="sticker p-6 max-w-sm flex flex-col gap-4 items-center">
          <div className="text-5xl" aria-hidden>🍩💥</div>
          <p className="text-xl font-extrabold">{he ? 'אופס, משהו נשבר' : 'Oops, something broke'}</p>
          <p className="text-choco-700">{he ? 'רעננו את הדף ונמשיך מאיפה שעצרתם.' : 'Reload the page and pick up where you left off.'}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-12 px-6 rounded-2xl border-2 border-choco-900 bg-flame-500 text-cream-50 font-bold shadow-sticker"
          >
            {he ? 'רענון' : 'Reload'}
          </button>
        </div>
      </div>
    );
  }
}
