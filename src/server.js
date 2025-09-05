const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET || "supersecretkey";

// Middleware
app.use(bodyParser.json());
app.use(cors({
  origin: ['http://localhost:5000', 'http://127.0.0.1:5000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// In-memory stores (demo only)
const users = [];
const userNotes = new Map();

// Notes endpoints
app.get("/api/notes", authenticateToken, (req, res) => {
  const notes = userNotes.get(req.user.username) || [];
  res.json({ notes });
});

app.post("/api/notes", authenticateToken, (req, res) => {
  const { title, content } = req.body;
  
  if (!title && !content) {
    return res.status(400).json({ error: "Title or content is required" });
  }

  const userNotesList = userNotes.get(req.user.username) || [];
  const newNote = {
    id: Date.now().toString(),
    title: title || "Untitled",
    content,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  userNotesList.push(newNote);
  userNotes.set(req.user.username, userNotesList);
  res.json({ message: "Note created successfully", note: newNote });
});

app.put("/api/notes/:noteId", authenticateToken, (req, res) => {
  const { noteId } = req.params;
  const { title, content } = req.body;
  
  const userNotesList = userNotes.get(req.user.username) || [];
  const noteIndex = userNotesList.findIndex(note => note.id === noteId);
  
  if (noteIndex === -1) {
    return res.status(404).json({ error: "Note not found" });
  }

  userNotesList[noteIndex] = {
    ...userNotesList[noteIndex],
    title: title || userNotesList[noteIndex].title,
    content: content || userNotesList[noteIndex].content,
    updatedAt: new Date().toISOString()
  };

  userNotes.set(req.user.username, userNotesList);
  res.json({ message: "Note updated successfully", note: userNotesList[noteIndex] });
});

app.delete("/api/notes/:noteId", authenticateToken, (req, res) => {
  const { noteId } = req.params;
  
  const userNotesList = userNotes.get(req.user.username) || [];
  const filteredNotes = userNotesList.filter(note => note.id !== noteId);
  
  if (filteredNotes.length === userNotesList.length) {
    return res.status(404).json({ error: "Note not found" });
  }

  userNotes.set(req.user.username, filteredNotes);
  res.json({ message: "Note deleted successfully" });
});

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

// Auth endpoints
app.post("/api/auth/register", async (req, res) => {
  const { username, email, password } = req.body;
  
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ error: "Username already taken" });
  }

  try {
    const hashed = await bcrypt.hash(password, 10);
    users.push({ username, email, password: hashed });
    res.json({ message: "User registered successfully!" });
  } catch (error) {
    res.status(500).json({ error: "Error creating user" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  
  if (!user) {
    return res.status(400).json({ error: "User not found" });
  }

  try {
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ error: "Invalid password" });
    }

    const token = jwt.sign({ username: user.username }, SECRET, { expiresIn: "24h" });
    res.json({ message: "Login successful", token });
  } catch (error) {
    res.status(500).json({ error: "Error during login" });
  }
});

app.get("/api/auth/profile", authenticateToken, (req, res) => {
  const user = users.find(u => u.username === req.user.username);
  if (!user) return res.status(404).json({ error: "User not found" });
  
  res.json({ 
    message: "Profile data", 
    user: {
      username: user.username,
      email: user.email
    }
  });
});

app.post("/api/auth/update-profile", authenticateToken, async (req, res) => {
  const user = users.find(u => u.username === req.user.username);
  if (!user) return res.status(404).json({ error: "User not found" });

  const { username, email, password } = req.body;

  // Check username change
  if (username && username !== user.username) {
    if (users.find(u => u.username === username)) {
      return res.status(400).json({ error: "Username already taken" });
    }
    user.username = username;
  }

  // Update email if provided
  if (email) {
    user.email = email;
  }

  // Update password if provided
  if (password) {
    user.password = await bcrypt.hash(password, 10);
  }

  res.json({ 
    message: "Profile updated successfully", 
    user: {
      username: user.username,
      email: user.email
    }
  });
});

// Handle SPA routing
app.use((req, res, next) => {
  if (req.url.startsWith('/api')) return next();
  if (req.url.includes('.')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
