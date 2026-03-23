import Navbar from './Navbar'
import { Outlet } from 'react-router-dom'

export default function Layout({ toastContainerEl }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      {toastContainerEl}
    </div>
  )
}
