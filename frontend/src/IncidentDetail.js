import { useState, useEffect } from "react";

function IncidentDetail({ incident, role, onBack, onStatusUpdate }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  // Load comments when page opens
  useEffect(() => {
    loadComments();
    if (role === "admin") {
      loadUsers();
    }
  }, [incident.id]);

  const loadComments = async () => {
    try {
      const response = await fetch(
        `https://ai-powered-enterprise-incident.onrender.com/incidents/${incident.id}/comments`,
        {
          headers: { Authorization: "Bearer " + token }
        }
      );
      const data = await response.json();
      if (response.ok) setComments(data);
    } catch (error) {
      setMessage("Error loading comments");
    }
  };

  const addComment = async () => {
    if (!newComment.trim()) {
      setMessage("Comment cannot be empty");
      return;
    }
    try {
      const response = await fetch(
        `https://ai-powered-enterprise-incident.onrender.com/incidents/${incident.id}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          },
          body: JSON.stringify({ text: newComment })
        }
      );
      const data = await response.json();
      if (response.ok) {
        setNewComment("");
        setMessage("Comment added");
        loadComments();
      } else {
        setMessage(data.message);
      }
    } catch (error) {
      setMessage("Error adding comment");
    }
  };

  const updateStatus = async (status) => {
    try {
      const response = await fetch(
        `https://ai-powered-enterprise-incident.onrender.com/incidents/${incident.id}`,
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
      if (response.ok) {
        setMessage("Status updated");
        onStatusUpdate();
      } else {
        setMessage(data.message);
      }
    } catch (error) {
      setMessage("Error updating status");
    }
  };

  const loadUsers = async () => {
    try {
      const response = await fetch("https://ai-powered-enterprise-incident.onrender.com/users", {
        headers: { Authorization: "Bearer " + token }
      });
      const data = await response.json();
      if (response.ok) setUsers(data);
    } catch (error) {
      setMessage("Error loading users");
    }
  };

  const assignIncident = async (userId) => {
    try {
      const response = await fetch(
        `https://ai-powered-enterprise-incident.onrender.com/incidents/${incident.id}/assign`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          },
          body: JSON.stringify({ assigned_to: userId })
        }
      );
      const data = await response.json();
      if (response.ok) {
        setMessage("Incident assigned successfully");
        onStatusUpdate();
      } else {
        setMessage(data.message);
      }
    } catch (error) {
      setMessage("Error assigning incident");
    }
  };

  return (
    <div>
      {/* Back Button */}
      <button className="btn-ghost" onClick={onBack}>
        Back to Dashboard
      </button>

      {/* Incident Info Card */}
      <div className="card">
        <h2>Incident Details</h2>

        <div className="detail-row">
          <span className="detail-label">Title</span>
          <span className="detail-value">{incident.title}</span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Description</span>
          <span className="detail-value">{incident.description}</span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Severity</span>
          <span
            className="detail-value"
            data-severity={incident.severity}
          >
            {incident.severity}
          </span>
        </div>

        {incident.assigned_to_name && (
          <div className="detail-row">
            <span className="detail-label">Assigned To</span>
            <span className="detail-value">{incident.assigned_to_name}</span>
          </div>
        )}

        <div className="detail-row">
          <span className="detail-label">Status</span>
          <span className={
            incident.status === "OPEN" ? "status-open" :
            incident.status === "IN_PROGRESS" ? "status-progress" :
            "status-resolved"
          }>
            {incident.status}
          </span>
        </div>

        <div className="detail-row">
          <span className="detail-label">Last Updated</span>
          <span className="detail-value">
            {incident.updated_at
              ? new Date(incident.updated_at).toLocaleString()
              : "—"}
          </span>
        </div>

        {/* Status Update — Manager and Admin only */}
        {(role === "manager" || role === "admin") && (
          <div className="detail-actions">
            <button
              onClick={() => updateStatus("IN_PROGRESS")}
            >
              Mark In Progress
            </button>
            <button
              onClick={() => updateStatus("RESOLVED")}
            >
              Mark Resolved
            </button>
          </div>
        )}

        {/* Assign — Admin only */}
        {role === "admin" && users.length > 0 && (
          <div className="detail-actions">
            <select
              onChange={(e) => {
                if (e.target.value) assignIncident(e.target.value);
              }}
              defaultValue=""
            >
              <option value="" disabled>
                Assign to user...
              </option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} — {user.role}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* AI Insight Panel */}
      {incident.ai_reason && (
        <div className="card ai-panel">
          <h2>🧠 AI Analysis</h2>
          <div className="ai-stat-row">
            <span className="ai-label">Confidence:</span>
            <div className="confidence-bar-bg">
              <div
                className="confidence-bar-fill"
                style={{ width: `${incident.ai_confidence}%` }}
              ></div>
            </div>
            <span className="ai-value">{incident.ai_confidence}%</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Reason</span>
            <span className="detail-value">{incident.ai_reason}</span>
          </div>
          {incident.ai_keywords && (
            <div className="ai-keywords">
              {incident.ai_keywords.split(", ").map((kw) => (
                <span key={kw} className="keyword-tag">
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Timeline Panel */}
      <div className="card">
        <h2>📍 Incident Timeline</h2>
        <div className="timeline">
          {/* Reported */}
          <div className="timeline-item completed">
            <div className="timeline-dot"></div>
            <div className="timeline-content">
              <strong>Incident Reported</strong>
              <span>
                {new Date(incident.created_at).toLocaleString()}
              </span>
            </div>
          </div>

          {/* In Progress */}
          {(incident.status === "IN_PROGRESS" ||
            incident.status === "RESOLVED") && (
            <div className="timeline-item completed">
              <div className="timeline-dot"></div>
              <div className="timeline-content">
                <strong>Marked In Progress</strong>
                <span>
                  {new Date(incident.updated_at).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Resolved */}
          {incident.status === "RESOLVED" && (
            <div className="timeline-item completed">
              <div className="timeline-dot"></div>
              <div className="timeline-content">
                <strong>Incident Resolved</strong>
                <span>
                  {new Date(incident.updated_at).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Future steps if OPEN */}
          {incident.status === "OPEN" && (
            <div className="timeline-item">
              <div className="timeline-dot"></div>
              <div className="timeline-content">
                <strong>Awaiting Triage</strong>
                <span>Pending action from Manager/Admin</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Comments Card */}
      <div className="card">
        <h2>Comments</h2>

        {/* All comments */}
        {comments.length === 0 ? (
          <p>No comments yet</p>
        ) : (
          <div className="comments-list">
            {comments.map((comment) => (
              <div key={comment.id} className="comment-item">
                <div className="comment-header">
                  <span className="comment-author">
                    {comment.author_name}
                  </span>
                  <span className="comment-role">
                    {comment.author_role}
                  </span>
                  <span className="comment-time">
                    {new Date(comment.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="comment-text">{comment.text}</div>
              </div>
            ))}
          </div>
        )}

        {/* Add comment — all roles */}
        <textarea
          placeholder="Write a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button onClick={addComment}>Add Comment</button>

        {message && <p>{message}</p>}
      </div>
    </div>
  );
}

export default IncidentDetail;