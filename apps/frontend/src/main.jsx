import React from 'react'
import { createRoot } from 'react-dom/client'

function App(){
  const [status, setStatus] = React.useState('loading')
  React.useEffect(()=>{ fetch('/api/health').then(r=>r.json()).then(()=>setStatus('ok')).catch(()=>setStatus('no')) }, [])
  return <div style={{padding:20,fontFamily:'sans-serif'}}>
    <h1>Agenda Jurídica — MVP</h1>
    <p>Backend: {status}</p>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
