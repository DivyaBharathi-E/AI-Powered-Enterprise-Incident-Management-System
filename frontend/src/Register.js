import { useState } from "react";

function Register({ setMessage, setShowRegister }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setMessage("Please fill in all fields");
      return;
    }

    try {
      const response = await fetch("https://ai-powered-enterprise-incident.onrender.com/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Registered successfully. Please login now.");
        setShowRegister(false);
      } else {
        setMessage(data.message || "Registration failed");
      }
    } catch (error) {
      setMessage("Error connecting to server");
    }
  };

  return (
    <div className="card auth-card">
      <h2>Create Account</h2>

      <input
        type="text"
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        type="email"
        placeholder="Email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <select
        value={role}
        onChange={(e) => setRole(e.target.value)}
      >
        <option value="user">User</option>
        <option value="manager">Manager</option>
        <option value="admin">Admin</option>
      </select>

      <button onClick={handleRegister}>Create Account</button>

      <button
        className="btn-ghost"
        onClick={() => setShowRegister(false)}
      >
        Already registered? Login
      </button>
    </div>
  );
}

export default Register;