import { useState } from "react";
import { Logo } from "../Logo/Logo.tsx";
import { useAuth } from "../../auth/AuthContext.tsx";
import "./Header.css";

export function Header() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    setError(null);
    setLoggingOut(true);

    try {
      await logout();
    } catch {
      setError("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  }

  return (
    <header className="app-header">
      <Logo compact />
      <div className="app-header__actions">
        <p className="app-header__greeting">Hello, {user?.username}</p>
        <button
          type="button"
          className="button button--ghost"
          onClick={() => {
            void handleLogout();
          }}
          disabled={loggingOut}
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
      {error ? (
        <p className="app-header__error" role="alert">
          {error}
        </p>
      ) : null}
    </header>
  );
}
