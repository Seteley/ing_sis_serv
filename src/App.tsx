import { Navigate, Route, Routes } from 'react-router-dom'
import { Banner, DemoControls, NavBar, Toaster } from './components/common/Chrome'
import Home from './pages/Home'
import Demo from './pages/Demo'
import Cliente from './pages/Cliente'
import Asesor from './pages/Asesor'

export default function App() {
  return (
    <div className="min-h-screen bg-fondo">
      <Banner />
      <NavBar />
      <Toaster />
      <main className="pt-[88px]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/cliente" element={<Cliente />} />
          <Route path="/asesor" element={<Asesor />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <DemoControls />
    </div>
  )
}
