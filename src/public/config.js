const config = {
  apiUrl: '/api'
};

// For production/deployment
if (!window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1')) {
  config.apiUrl = 'https://retroauth-system.onrender.com/api';
}
