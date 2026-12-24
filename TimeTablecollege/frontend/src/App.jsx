import './App.css'
import { lazy, Suspense } from 'react'
const Planner = lazy(() => import('./planner/Planner'))
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Navbar from './components/Navbar'
import Teachers from './pages/Teachers'
const GenerateCharts = lazy(() => import('./pages/GenerateCharts'))
import GenerateSchedule from './pages/GenerateSchedule'
import Subjects from './pages/Subjects'
import AssignSubjects from './pages/AssignSubjects'

function Layout({ children }) {

  const location = useLocation()

  const hideNavbarPath = ['/login', '/register', '/planner']

  return (

    <>
      {!hideNavbarPath.includes(location.pathname) && <Navbar />}
      {children}
    </>

  )
}


function App() {

  return (
    <>
      <BrowserRouter>

        <Layout >
          <Routes>
            <Route path="/planner" element={<Suspense fallback={<p role="status">Loading planner...</p>}><Planner /></Suspense>} />

            <Route path='/login' element={<Login />} />
            <Route path='/register' element={<Register />} />

            <Route path='/' element={<Dashboard />} >

              <Route path='/render-charts' element={<Suspense fallback={<p role="status">Loading charts...</p>}><GenerateCharts /></Suspense>} />
              <Route path='/teachers/create' element={<Teachers />} />

              <Route path='/subjects' element={<Subjects />} />

              <Route path='/schedule' element={<GenerateSchedule />} />


              <Route path='/assign-subjects' element={<AssignSubjects />} />
            </Route>


          </Routes>
        </Layout>

      </BrowserRouter>
    </>
  )
}

export default App
