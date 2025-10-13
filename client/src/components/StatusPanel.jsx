import AdminPanel from "./AdminPanel";

export default function StatusPanel({
  token,
  user,
  onFetchMe,
  showAdminPanel,
  adminData,
  onAdminAction,
}) {
  // Show welcome message when not logged in
  if (!token) {
    return (
      <div className="panel">
        <h4>Get Started</h4>
        <p className="small">
          Create an account or sign in to access the Event Loop platform.
        </p>
      </div>
    );
  }

  // Show loading state if no user data yet
  if (!user) {
    return (
      <div className="panel">
        <h4>Loading...</h4>
        <button onClick={onFetchMe} className="primary">
          Load Profile
        </button>
      </div>
    );
  }

  // For regular users - show clean user info
  if (user.role !== "admin") {
    return (
      <div className="panel">
        <h4>Welcome, {user.firstName}!</h4>
        <div className="small" style={{ marginBottom: "8px" }}>
          {user.email} • {user.role}
        </div>
      </div>
    );
  }

  // For admins - show debug info + admin panel
  return (
    <div>
      <div className="panel">
        <h4>Admin Status</h4>
        <div className="small" style={{ marginBottom: "8px" }}>
          Logged in as: {user.firstName} {user.lastName} ({user.email})
        </div>

        {/* Debug info only for admins */}
        <details style={{ marginTop: "12px" }}>
          <summary className="small" style={{ cursor: "pointer" }}>
            Debug Info
          </summary>
          <div style={{ marginTop: "8px" }}>
            <div className="inline">
              <strong>Token:</strong>
            </div>
            <pre style={{ fontSize: "10px" }}>{token}</pre>
            <h5>/me (protected)</h5>
            <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <button onClick={onFetchMe} className="primary">
                Get /me
              </button>
              <button onClick={onFetchMe} type="button">
                Refresh /me
              </button>
            </div>
            <pre style={{ fontSize: "10px" }}>
              {JSON.stringify(user, null, 2)}
            </pre>
          </div>
        </details>
      </div>

      {showAdminPanel && (
        <AdminPanel adminData={adminData} onAdminAction={onAdminAction} />
      )}
    </div>
  );
}
