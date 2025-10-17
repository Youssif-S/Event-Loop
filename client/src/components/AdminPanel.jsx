import { useState } from "react";

export default function AdminPanel({ adminData, onAdminAction }) {
  const [newAdmin, setNewAdmin] = useState({
    name: "",
    email: "",
    password: "",
    role: "admin",
  });

  const handleCreateAdmin = async () => {
    const [firstName, lastName] = newAdmin.name.split(/\s+/, 2);
    const adminData = {
      firstName,
      lastName,
      email: newAdmin.email,
      password: newAdmin.password,
      role: newAdmin.role,
    };

    const success = await onAdminAction("createAdmin", adminData);
    if (success) {
      setNewAdmin({ name: "", email: "", password: "", role: "admin" });
    }
  };

  return (
    <div className="panel" style={{ marginTop: "12px" }}>
      <h4>Admin Panel</h4>
      <details style={{ marginBottom: "16px" }}>
        <summary className="small" style={{ cursor: "pointer" }}>
          Debug Tools
        </summary>
        <div style={{ marginTop: "8px", display: "flex", gap: "8px" }}>
          <button
            onClick={() => {
              if (confirm("Clear token (both storages) and reload page?")) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                sessionStorage.removeItem("token");
                sessionStorage.removeItem("user");
                window.location.reload();
              }
            }}
            style={{
              fontSize: "12px",
              padding: "4px 8px",
              background: "#dc2626",
              color: "white",
              border: "none",
            }}
          >
            Clear Token
          </button>
          <button
            onClick={() => {
              console.log("localStorage.token:", localStorage.getItem("token"));
              console.log("sessionStorage.token:", sessionStorage.getItem("token"));
            }}
            style={{ fontSize: "12px", padding: "4px 8px" }}
          >
            Log Token
          </button>
        </div>
      </details>
      <div style={{ marginBottom: "8px" }}>
        <button
          onClick={() => onAdminAction("refreshAdmins")}
          className="primary"
        >
          Refresh admins
        </button>
        <button
          onClick={() => onAdminAction("refreshRequests")}
          className="primary"
          style={{ marginLeft: "8px" }}
        >
          Refresh
        </button>
      </div>

      {/* Admin List */}
      <div>
        {adminData.users?.length > 0 ? (
          adminData.users.map((user) => (
            <div
              key={user.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "6px 0",
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <div>
                <strong>
                  {[user.firstName, user.lastName].filter(Boolean).join(" ") ||
                    "--"}
                </strong>
                <div className="small">
                  {user.email} • {user.role}
                </div>
              </div>
              <button onClick={() => onAdminAction("deleteAdmin", user.id)}>
                Delete
              </button>
            </div>
          ))
        ) : (
          <div className="small">(no admin users)</div>
        )}
      </div>

      <hr />

      {/* Role Requests */}
      <h5>Role Requests</h5>
      <div>
        {adminData.requests?.length > 0 ? (
          adminData.requests.map((request) => (
            <div
              key={request.id}
              style={{ padding: "8px", borderBottom: "1px solid #f1f5f9" }}
            >
              <div>
                <strong>
                  {[request.user?.firstName, request.user?.lastName]
                    .filter(Boolean)
                    .join(" ") || "--"}
                </strong>
                <div className="small">
                  {request.user?.email} • requested:{" "}
                  <strong>{request.requestedRole}</strong>
                </div>
                <div className="small">status: {request.status}</div>
              </div>

              {request.status === "pending" && (
                <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                  <select
                    defaultValue={request.requestedRole}
                    onChange={(e) => (request.selectedRole = e.target.value)}
                  >
                    <option value="staff">Staff</option>
                    <option value="ta">TA</option>
                    <option value="professor">Professor</option>
                  </select>
                  <button
                    onClick={() => onAdminAction("denyRequest", request.id)}
                  >
                    Deny
                  </button>
                  <button onClick={() => onAdminAction("sendEmail", request)}>
                    Send Email
                  </button>
                </div>
              )}

              {request.status === "email_sent" && (
                <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                  <button
                    onClick={() => onAdminAction("resendEmail", request.id)}
                  >
                    Resend Email
                  </button>
                  <button
                    onClick={() => onAdminAction("deleteRequest", request.id)}
                  >
                    Delete
                  </button>
                </div>
              )}

              {request.status !== "pending" &&
                request.status !== "email_sent" && (
                  <div
                    style={{ display: "flex", gap: "8px", marginTop: "4px" }}
                  >
                    <button
                      onClick={() => onAdminAction("deleteRequest", request.id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
            </div>
          ))
        ) : (
          <div className="small">(no requests)</div>
        )}
      </div>

      <hr />

      {/* Create Admin */}
      <h5>Create admin / event office</h5>
      <div>
        <label>Name (first last)</label>
        <input
          value={newAdmin.name}
          onChange={(e) =>
            setNewAdmin((prev) => ({ ...prev, name: e.target.value }))
          }
          placeholder="First Last"
        />
        <label>Email</label>
        <input
          value={newAdmin.email}
          onChange={(e) =>
            setNewAdmin((prev) => ({ ...prev, email: e.target.value }))
          }
          placeholder="email@guc.edu.eg"
        />
        <label>Password</label>
        <input
          type="password"
          value={newAdmin.password}
          onChange={(e) =>
            setNewAdmin((prev) => ({ ...prev, password: e.target.value }))
          }
        />
        <label>Role</label>
        <select
          value={newAdmin.role}
          onChange={(e) =>
            setNewAdmin((prev) => ({ ...prev, role: e.target.value }))
          }
        >
          <option value="admin">Admin</option>
          <option value="event_office">Event Office</option>
        </select>
        <div style={{ marginTop: "8px" }}>
          <button onClick={handleCreateAdmin} className="primary">
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
