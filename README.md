# RetroAuth System

A retro-themed authentication system with note-taking capabilities, built with Node.js and Express.

## Features

- 🚀 Retro space theme with animated stars
- 🔐 User authentication (login/register)
- 👤 Profile management
- 📝 Notes management system
- ✨ Modern glassmorphic UI

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Authentication: JWT
- Database: In-memory storage (for demo purposes)

## Getting Started

1. Clone the repository
```bash
git clone https://github.com/YourUsername/retroauth-system.git
cd retroauth-system
```

2. Install dependencies
```bash
npm install
```

3. Start the server
```bash
node server.js
```

4. Open http://localhost:5000 in your browser

## Usage

1. Register a new account or login
2. Access your notes dashboard
3. Create, edit, and manage your notes
4. Update your profile settings

## Security Features

- Password hashing using bcrypt
- JWT for authentication
- Secure password update system
- Protected routes

## Deployment

This application can be easily deployed to Render.com:

1. Fork this repository
2. Create a new Web Service on Render
3. Connect your GitHub repository
4. Use the following settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Add the following environment variables:
   - `NODE_ENV`: production
   - `JWT_SECRET`: [generate a secure random string]

## Contributing

Feel free to open issues and submit pull requests.

## License

MIT License - feel free to use this project for learning or personal use.
