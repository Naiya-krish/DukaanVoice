import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Khata from './pages/Khata'
import Settings from './pages/Settings'
import Transactions from './pages/Transactions'
import Voice from './pages/Voice'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/voice" element={<Voice />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/khata" element={<Khata />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
