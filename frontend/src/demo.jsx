import {createRoot} from 'react-dom/client'
import {MemoryRouter} from 'react-router-dom'
import Planner from './planner/Planner'
import './index.css'

createRoot(document.getElementById('root')).render(<MemoryRouter><Planner /></MemoryRouter>)
