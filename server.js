const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET = process.env.JWT_SECRET || "supersecretkey";

// Security middleware
app.use(cors({
  origin: ['https://retroauth-system.hasith07.github.io', 'http://localhost:5000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Handle SPA routing
app.get('*', (req, res, next) => {
  if (req.url.startsWith('/api')) return next();
  if (req.url.includes('.')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// In-memory stores (demo only)
const users = [];
const userNotes = new Map(); // Store notes for each user

// Notes endpoints
app.get("/api/notes", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    const notes = userNotes.get(decoded.username) || [];
    res.json({ notes });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

app.post("/api/notes", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    const { title, content } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({ error: "Title and content are required" });
    }

    const userNotesList = userNotes.get(decoded.username) || [];
    const newNote = {
      id: Date.now().toString(),
      title,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    userNotesList.push(newNote);
    userNotes.set(decoded.username, userNotesList);
    res.json({ message: "Note created successfully", note: newNote });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

app.put("/api/notes/:noteId", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    const { noteId } = req.params;
    const { title, content } = req.body;
    
    const userNotesList = userNotes.get(decoded.username) || [];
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

    userNotes.set(decoded.username, userNotesList);
    res.json({ message: "Note updated successfully", note: userNotesList[noteIndex] });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

app.delete("/api/notes/:noteId", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    const { noteId } = req.params;
    
    const userNotesList = userNotes.get(decoded.username) || [];
    const filteredNotes = userNotesList.filter(note => note.id !== noteId);
    
    if (filteredNotes.length === userNotesList.length) {
      return res.status(404).json({ error: "Note not found" });
    }

    userNotes.set(decoded.username, filteredNotes);
    res.json({ message: "Note deleted successfully" });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

// Update Profile
app.post("/api/auth/update-profile", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    const user = users.find(u => u.username === decoded.username);
    if (!user) return res.status(404).json({ error: "User not found" });

    // Update user details
    const { username, email, password } = req.body;
    
    // Check username change
    if (username && username !== user.username) {
      // Check if new username is already taken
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
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

// Register
app.post("/api/auth/register", async (req, res) => {
  const { username, email, password } = req.body;
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ error: "User already exists" });
  }
  const hashed = await bcrypt.hash(password, 10);
  users.push({ username, email, password: hashed });
  res.json({ message: "User registered successfully!" });
});

// Login
app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  if (!user) return res.status(400).json({ error: "User not found" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ error: "Invalid password" });

  const token = jwt.sign({ username }, SECRET, { expiresIn: "1h" });
  res.json({ message: "Login successful", token });
});

// Profile (protected)
app.get("/api/auth/profile", (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    const user = users.find(u => u.username === decoded.username);
    if (!user) return res.status(404).json({ error: "User not found" });
    
    res.json({ 
      message: "Profile data", 
      user: {
        username: user.username,
        email: user.email
      }
    });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
