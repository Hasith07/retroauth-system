// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    loadUserInfo();
    loadNotes();
});

// Load user information
async function loadUserInfo() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${config.apiUrl}/auth/profile`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const data = await response.json();
        if (data.user) {
            document.getElementById('username').textContent = data.user.username;
        }
    } catch (error) {
        console.error('Error loading user info:', error);
    }
}

// Notes state
let currentNote = null;
let notes = [];

// Load all notes
async function loadNotes() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${config.apiUrl}/notes`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const data = await response.json();
        notes = data.notes || [];
        displayNotes();
    } catch (error) {
        console.error('Error loading notes:', error);
    }
}

// Display notes in the sidebar
function displayNotes() {
    const notesList = document.getElementById('notesList');
    notesList.innerHTML = '';
    notes.forEach(note => {
        const noteElement = document.createElement('div');
        noteElement.className = 'note-item';
        if (currentNote && currentNote._id === note._id) {
            noteElement.classList.add('active');
        }
        noteElement.textContent = note.title || 'Untitled Note';
        noteElement.onclick = () => selectNote(note);
        notesList.appendChild(noteElement);
    });
}

// Select a note to edit
function selectNote(note) {
    currentNote = note;
    document.getElementById('noteTitle').value = note.title || '';
    document.getElementById('noteContent').value = note.content || '';
    displayNotes(); // Refresh the list to update active state
}

// Clear the editor
function clearEditor() {
    currentNote = null;
    document.getElementById('noteTitle').value = '';
    document.getElementById('noteContent').value = '';
    displayNotes();
}

// Save note
async function saveNote() {
    const title = document.getElementById('noteTitle').value;
    const content = document.getElementById('noteContent').value;
    
    if (!title && !content) {
        alert('Please add a title or content to your note');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const method = currentNote ? 'PUT' : 'POST';
        const url = currentNote 
            ? `${config.apiUrl}/notes/${currentNote.id || currentNote._id}`
            : `${config.apiUrl}/notes`;

        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ title, content })
        });

        const data = await response.json();
        if (data.error) {
            throw new Error(data.error);
        }

        await loadNotes();
        clearEditor();
    } catch (error) {
        alert('Error saving note: ' + error.message);
    }
}

// Delete note
async function deleteNote() {
    if (!currentNote) {
        alert('No note selected');
        return;
    }

    if (!confirm('Are you sure you want to delete this note?')) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
    await fetch(`${config.apiUrl}/notes/${currentNote.id || currentNote._id}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        });

        await loadNotes();
        clearEditor();
    } catch (error) {
        alert('Error deleting note: ' + error.message);
    }
}

// Event Listeners
document.getElementById('newNoteBtn').addEventListener('click', clearEditor);
document.getElementById('saveNoteBtn').addEventListener('click', saveNote);
document.getElementById('deleteNoteBtn').addEventListener('click', deleteNote);

// Create starry background
function createStars() {
    const stars = document.getElementById('stars');
    const numberOfStars = 50;
    for (let i = 0; i < numberOfStars; i++) {
        createStar(stars);
    }
}

createStars();

// Logout function
function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}
