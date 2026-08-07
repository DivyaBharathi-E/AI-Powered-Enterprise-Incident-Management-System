import { useState, useEffect } from "react";
import Login from "./Login";
import Register from "./Register";
import IncidentDetail from "./IncidentDetail";
import "./App.css";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [incidents, setIncidents] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [filterSeverity, setFilterSeverity] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Auto load incidents after login
  useEffect(() => {
    if (isLoggedIn) {
      const savedRole = localStorage.getItem("role");
      setRole(savedRole);
      loadIncidents();
    }
  }, [isLoggedIn]);

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setIsLoggedIn(false);
    setRole("");
    setIncidents([]);
    setSelectedIncident(null);
    setMessage("");
  };

  // LOAD INCIDENTS
  const loadIncidents = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch("https://ai-powered-enterprise-incident.onrender.com/incidents", {
        method: "GET",
        headers: { Authorization: "Bearer " + token }
      });

      const data = await response.json();

      if (response.ok) {
        setIncidents(data);
      } else {
        setMessage(data.message || "Failed to load incidents");
      }
    } catch (error) {
      setMessage("Error loading incidents");
    }
  };

  // SUBMIT INCIDENT
  const submitIncident = async () => {
    if (!title || !description) {
      setMessage("Please fill in title and description");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("https://ai-powered-enterprise-incident.onrender.com/incidents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token
        },
        body: JSON.stringify({ title, description })
      });

      const data = await response.json();
      setMessage(data.message);

      if (data.severity === "CRITICAL") {
        alert("CRITICAL Incident Detected — Immediate action required!");
      }

      setTitle("");
      setDescription("");
      loadIncidents();
    } catch (error) {
      setMessage("Error submitting incident");
    }
  };

  // UPDATE STATUS
  const updateStatus = async (id, status) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://ai-powered-enterprise-incident.onrender.com/incidents/${id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();
      setMessage(data.message);
      loadIncidents();
    } catch (error) {
      setMessage("Error updating status");
    }
  };

  // ADMIN TEST
  const accessAdmin = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("https://ai-powered-enterprise-incident.onrender.com/admin", {
        headers: { Authorization: "Bearer " + token }
      });
      const data = await response.json();
      setMessage(data.message);
    } catch (error) {
      setMessage("Error accessing admin route");
    }
  };

  // STATS — calculated from incidents
  const stats = {
    total: incidents.length,
    critical: incidents.filter((i) => i.severity === "CRITICAL").length,
    inProgress: incidents.filter((i) => i.status === "IN_PROGRESS").length,
    resolved: incidents.filter((i) => i.status === "RESOLVED").length
  };

  // FILTERED INCIDENTS
  const filteredIncidents = incidents.filter((incident) => {
    const matchesSearch =
      searchText === "" ||
      incident.title.toLowerCase().includes(searchText.toLowerCase()) ||
      incident.description.toLowerCase().includes(searchText.toLowerCase());

    const matchesSeverity =
      filterSeverity === "ALL" || incident.severity === filterSeverity;

    const matchesStatus =
      filterStatus === "ALL" || incident.status === filterStatus;

    return matchesSearch && matchesSeverity && matchesStatus;
  });

  return (
    <div className="container">
      {/* NAVBAR */}
      <div className="navbar">
        Incident Management System
        {isLoggedIn && (
          <div className="navbar-right">
            <span className="navbar-role">{role}</span>
            <button className="btn-logout" onClick={logout}>
              Logout
            </button>
          </div>
        )}
      </div>

      {/* AUTH PAGES */}
      {!isLoggedIn ? (
        showRegister ? (
          <Register
            setMessage={setMessage}
            setShowRegister={setShowRegister}
          />
        ) : (
          <Login
            setMessage={setMessage}
            setIsLoggedIn={setIsLoggedIn}
            setShowRegister={setShowRegister}
          />
        )
      ) : selectedIncident ? (
        // INCIDENT DETAIL PAGE
        <IncidentDetail
          incident={selectedIncident}
          role={role}
          onBack={() => {
            setSelectedIncident(null);
            loadIncidents();
          }}
          onStatusUpdate={() => {
            loadIncidents();
          }}
        />
      ) : (
        // DASHBOARD
        <>
          {/* STATS CARDS */}
          <div className="stats-grid">
            <div className="stat-card">
              <p className="stat-label">Total</p>
              <p className="stat-number">{stats.total}</p>
            </div>
            <div className="stat-card critical">
              <p className="stat-label">Critical</p>
              <p className="stat-number">{stats.critical}</p>
            </div>
            <div className="stat-card open">
              <p className="stat-label">In Progress</p>
              <p className="stat-number">{stats.inProgress}</p>
            </div>
            <div className="stat-card resolved">
              <p className="stat-label">Resolved</p>
              <p className="stat-number">{stats.resolved}</p>
            </div>
          </div>

          {/* SUBMIT INCIDENT */}
          <div className="card">
            <h2>Report Incident</h2>

            <input
              type="text"
              placeholder="Incident Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <textarea
              placeholder="Incident Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <button onClick={submitIncident}>Submit Incident</button>

            {role === "admin" && (
              <button
                className="btn-ghost"
                onClick={accessAdmin}
              >
                Admin Panel
              </button>
            )}
          </div>

          {/* INCIDENTS TABLE */}
          <div className="card">
            <h2>All Incidents</h2>

            {/* SEARCH AND FILTER */}
            <div className="filter-row">
              <input
                type="text"
                placeholder="Search incidents..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{ marginTop: 0 }}
              />

              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                style={{ marginTop: 0 }}
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ marginTop: 0 }}
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th>Updated At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncidents.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center" }}>
                      No incidents found
                    </td>
                  </tr>
                ) : (
                  filteredIncidents.map((incident) => (
                    <tr key={incident.id}>
                      <td>{incident.id}</td>

                      <td
                        style={{ cursor: "pointer" }}
                        onClick={() => setSelectedIncident(incident)}
                      >
                        {incident.title}
                      </td>

                      <td data-severity={incident.severity}>
                        {incident.severity}
                      </td>

                      <td>
                        {incident.assigned_to_name ? incident.assigned_to_name : "—"}
                      </td>

                      <td>
                        <span className={
                          incident.status === "OPEN"
                            ? "status-open"
                            : incident.status === "IN_PROGRESS"
                            ? "status-progress"
                            : "status-resolved"
                        }>
                          {incident.status}
                        </span>
                      </td>

                      <td>
                        {incident.updated_at
                          ? new Date(incident.updated_at).toLocaleString()
                          : "—"}
                      </td>

                      <td>
                        {(role === "manager" || role === "admin") && (
                          <>
                            <button
                              onClick={() =>
                                updateStatus(incident.id, "IN_PROGRESS")
                              }
                            >
                              Start
                            </button>
                            <button
                              onClick={() =>
                                updateStatus(incident.id, "RESOLVED")
                              }
                            >
                              Resolve
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {message && <p>{message}</p>}
        </>
      )}
    </div>
  );
}

export default App;