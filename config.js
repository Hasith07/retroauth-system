const config = {
  apiUrl: 'https://retroauth-system.onrender.com/api'
};

// For local development
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
  config.apiUrl = '/api';
}
