import { Navigate, Outlet } from 'react-router-dom'
import Aside from '../components/Aside'

export default function Dashboard() {
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />
  return <div className="flex flex-wrap md:flex-nowrap">
    <Aside />
    <main className="min-w-0 flex-1 bg-gray-100 min-h-screen overflow-auto"><Outlet /></main>
  </div>
}
