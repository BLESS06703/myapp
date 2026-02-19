import React from 'react'
import ReactDOM from 'react-dom/client'
import { AuthProvider } from './AuthContext'
import App from './App'  // Import App instead of Login

ReactDOM.createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />  {/* Render App, which will handle showing Login or Tasks */}
  </AuthProvider>
)