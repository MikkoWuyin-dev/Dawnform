import { Component, type ErrorInfo, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

type Props = { children: ReactNode; resetKey: string };
type State = { error: Error | null; key: string };

/**
 * Route-level failure boundary (audit C4).
 *
 * Before this, a throw inside a lazy page — or a chunk that fails to load —
 * unmounted the whole app to a blank canvas, which is indistinguishable from a
 * dead product. The boundary keeps the shell (nav, title, skin) alive, names
 * what broke, and offers two controls that both do something: "Try again"
 * clears the caught error and re-renders the route, "Back to dashboard"
 * navigates. It also resets on its own when the pathname changes, so a user
 * who clicks a sidebar link out of a broken page is not stuck on the message.
 */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // No telemetry endpoint in a demo kit; keep it in the console for the host app.
    console.error("[route-error]", error, info.componentStack);
  }

  /**
   * A pathname change clears the error, so clicking a sidebar link out of a
   * broken page never strands the user on the message. Derived in render-free
   * lifecycle (no extra state update round-trip).
   */
  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.key) return { key: props.resetKey, error: null };
    return null;
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <RouteErrorFallback
        message={error.message || String(error)}
        onRetry={() => this.setState({ error: null })}
      />
    );
  }
}

/** Presentational half, so the router hook lives in a function component. */
function RouteErrorFallback({ message, onRetry }: { message: string; onRetry: () => void }) {
  const navigate = useNavigate();

  return (
    <div
      role="alert"
      className="card-surface flex max-w-lg flex-col gap-3 rounded-2xl border border-border bg-surface p-6"
    >
      <p className="text-lg font-semibold tracking-tight">This page could not be displayed</p>
      <p className="text-sm text-muted">
        The route threw while rendering. Nothing was saved and the rest of the workspace still
        works — you can retry here or go back to the dashboard.
      </p>
      <pre className="max-h-32 overflow-auto rounded-xl border border-border/60 bg-surface-secondary/60 p-3 text-xs whitespace-pre-wrap">
        {message}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl bg-accent px-3.5 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="rounded-xl border border-border px-3.5 py-2 text-sm font-medium transition-colors hover:bg-surface-secondary"
        >
          Back to dashboard
        </button>
      </div>
    </div>
  );
}
