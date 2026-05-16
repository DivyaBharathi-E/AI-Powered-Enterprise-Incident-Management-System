const express = require("express");
require("dotenv").config();
const pool = require("./db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const { predictSeverity } = require("./services/aiService");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = process.env.JWT_SECRET;

// ------------------------------
// Test database connection
// ------------------------------
app.get("/db-test", async (req, res) => {
try {
const result = await pool.query("SELECT NOW()");
res.json({
message: "Database connected successfully",
time: result.rows[0],
});
} catch (error) {
res.status(500).json({ error: error.message });
}
});

// ------------------------------
// REGISTER
// ------------------------------
app.post("/register", async (req, res) => {
const name = req.body.name;
const email = req.body.email.trim().toLowerCase(); // ✅ FIX
const password = req.body.password;
const role = req.body.role;

try {
const hashedPassword = await bcrypt.hash(password, 10);


await pool.query(
  "INSERT INTO users (name, email, password, role) VALUES ($1,$2,$3,$4)",
  [name, email, hashedPassword, role || "user"]
);

res.status(201).json({
  message: "User registered successfully",
});


} catch (error) {
res.status(500).json({ error: error.message });
}
});

// ------------------------------
// LOGIN
// ------------------------------
app.post("/login", async (req, res) => {

const email = req.body.email.trim().toLowerCase(); // ✅ FIX
const password = req.body.password;
try {


const result = await pool.query(
  "SELECT * FROM users WHERE LOWER(email) = $1",
  [email]
);

if (result.rows.length === 0) {
  return res.status(400).json({ message: "User not found" });
}

const user = result.rows[0];

const isMatch = await bcrypt.compare(password, user.password);

if (!isMatch) {
  return res.status(400).json({ message: "Invalid credentials" });
}

const token = jwt.sign(
  { userId: user.id, email: user.email, role: user.role },
  SECRET_KEY,
  { expiresIn: "1h" }
);

res.json({
  message: "Login successful",
  token,
  role: user.role   // ✅ ADD THIS
});

} catch (error) {
res.status(500).json({ error: error.message });
}

});

// ------------------------------
// AUTH MIDDLEWARE
// ------------------------------
function authenticateToken(req, res, next) {

const authHeader = req.headers["authorization"];

if (!authHeader) {
return res.status(401).json({ message: "Access denied" });
}

const token = authHeader.split(" ")[1];

try {


const verified = jwt.verify(token, SECRET_KEY);
req.user = verified;

next();


} catch (err) {


return res.status(403).json({ message: "Invalid token" });


}

}

// ------------------------------
// ROLE MIDDLEWARE
// ------------------------------
function authorizeRole(allowedRoles) {

return (req, res, next) => {


if (!allowedRoles.includes(req.user.role)) {
  return res.status(403).json({
    message: "Forbidden: Insufficient role",
  });
}

next();


};

}

// ------------------------------
// ROLE PROTECTED ROUTES
// ------------------------------

// Admin only
app.get(
"/admin",
authenticateToken,
authorizeRole(["admin"]),
(req, res) => {
res.json({ message: "Welcome Admin" });
}
);

// Manager + Admin
app.get(
"/manager",
authenticateToken,
authorizeRole(["manager","admin"]),
(req, res) => {
res.json({ message: "Manager Access Granted" });
}
);

// ------------------------------
// CREATE INCIDENT (Day 11)
// ------------------------------
// CREATE INCIDENT (AI Enabled)
app.post(
"/incidents",
authenticateToken,
async (req, res) => {

const { title, description } = req.body;
const userId = req.user.userId;

try {

  // 🔹 Ask AI to predict severity
 
    const aiResult = await predictSeverity(title, description);
    const severity = aiResult.severity || "MEDIUM";
    const confidence = aiResult.confidence || 0;
    const aiReason = aiResult.reason || "";
    const matchedKeywords = aiResult.matchedKeywords || [];

    await pool.query(
      "INSERT INTO incidents (title, description, severity, status, reported_by, ai_confidence, ai_reason, ai_keywords) VALUES ($1,$2,$3,'OPEN',$4,$5,$6,$7)",
      [title, description, severity, userId, confidence, aiReason, matchedKeywords.join(", ")]
    );

    res.json({
      message: "Incident reported successfully",
      severity,
      confidence,
      aiReason,
      matchedKeywords
    });
} catch (error) {

  res.status(500).json({ error: error.message });

}
}
);

// ------------------------------
// DAY 12 FEATURE
// GET ALL INCIDENTS
// ------------------------------
app.get(
"/incidents",
authenticateToken,
async (req, res) => {

try {
    const result = await pool.query(
      `SELECT i.id, i.title, i.description, i.severity, i.status, i.updated_at, i.created_at, 
              i.ai_confidence, i.ai_reason, i.ai_keywords, i.assigned_to, u.name AS assigned_to_name
       FROM incidents i
       LEFT JOIN users u ON i.assigned_to = u.id
       ORDER BY i.id DESC`
    );

  res.json(result.rows);

} catch (error) {

  res.status(500).json({ error: error.message });

}

}
);
// ------------------------------
// DAY 13 FEATURE
// UPDATE INCIDENT STATUS
// ------------------------------
app.patch(
"/incidents/:id",
authenticateToken,
authorizeRole(["manager","admin"]),
async (req, res) => {

const { id } = req.params;
const { status } = req.body;

try {

await pool.query(
"UPDATE incidents SET status=$1, updated_at=NOW() WHERE id=$2",
[status, id]
);

res.json({
message: "Incident status updated"
});

} catch (error) {

res.status(500).json({ error: error.message });

}

}
);
// ------------------------------
// ------------------------------
// GET COMMENTS FOR AN INCIDENT
// ------------------------------
app.get(
  "/incidents/:id/comments",
  authenticateToken,
  async (req, res) => {
    const { id } = req.params;
    try {
      const result = await pool.query(
        `SELECT comments.id, comments.text, comments.created_at,
                users.name as author_name, users.role as author_role
         FROM comments
         JOIN users ON comments.user_id = users.id
         WHERE comments.incident_id = $1
         ORDER BY comments.created_at ASC`,
        [id]
      );
      res.json(result.rows);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// ------------------------------
// ADD COMMENT TO AN INCIDENT
// ------------------------------
app.post(
  "/incidents/:id/comments",
  authenticateToken,
  async (req, res) => {
    const { id } = req.params;
    const { text } = req.body;
    const userId = req.user.userId;

    if (!text || text.trim() === "") {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    try {
      await pool.query(
        "INSERT INTO comments (incident_id, user_id, text) VALUES ($1, $2, $3)",
        [id, userId, text]
      );
      res.json({ message: "Comment added successfully" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// ------------------------------
// GET ALL USERS (Admin only)
// ------------------------------
app.get(
  "/users",
  authenticateToken,
  authorizeRole(["admin"]),
  async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT id, name, email, role FROM users ORDER BY name ASC"
      );
      res.json(result.rows);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// ------------------------------
// ASSIGN INCIDENT (Admin only)
// ------------------------------
app.patch(
  "/incidents/:id/assign",
  authenticateToken,
  authorizeRole(["admin"]),
  async (req, res) => {
    const { id } = req.params;
    const { assigned_to } = req.body;
    try {
      await pool.query(
        "UPDATE incidents SET assigned_to = $1, updated_at = NOW() WHERE id = $2",
        [assigned_to, id]
      );
      res.json({ message: "Incident assigned successfully" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// ------------------------------


const PORT = process.env.PORT || 5000;


app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});