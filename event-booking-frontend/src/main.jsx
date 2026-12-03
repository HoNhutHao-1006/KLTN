import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ServerWakeupGate from './components/common/ServerWakeupGate.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ServerWakeupGate>
      <App />
    </ServerWakeupGate>
  </React.StrictMode>,
)
