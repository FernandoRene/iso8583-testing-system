import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { 
  Home, 
  Send, 
  Settings, 
  Activity, 
  Network,
  TestTube2,
  FileText,
  BarChart3,

  Search
} from 'lucide-react'

// Importar páginas (las crearemos después)
import HomePage from './pages/HomePage'
import TransactionPage from './pages/TransactionPage'
import ConnectionPage from './pages/ConnectionPage'
import MockConfigPage from './pages/MockConfigPage'
import DashboardPage from './pages/DashboardPage'
import ParseTracePage from './pages/ParseTracePage';
import CustomTransactionBuilder from './pages/CustomTransactionBuilder';
import TemplatesPage from './pages/TemplatesPage';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Layout />
      </div>
    </Router>
  )
}

function Layout() {
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const navigation = [
    { name: 'Inicio', path: '/', icon: Home },
    { name: 'Transacciones', path: '/transactions', icon: Send },
    { name: 'Conexión', path: '/connection', icon: Network },
    { name: 'Config Mock', path: '/mock-config', icon: TestTube2 },
    { name: 'Dashboard', path: '/dashboard', icon: BarChart3 },
    { name: 'Parse & Trace', path: '/parse', icon: Search },
    { name: 'Constructor Custom', path: '/custom-builder', icon: Send },
    { name: 'Templates', path: '/templates', icon: FileText }
  ]

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={`
          ${sidebarOpen ? 'w-64' : 'w-20'} 
          bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700
          transition-all duration-300 ease-in-out
          flex flex-col
        `}
      >
        {/* Header del Sidebar */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <div>
                <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                  ISO8583 Testing
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Universidad Unión Bolivariana
                </p>
              </div>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <Settings className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </button>
          </div>
        </div>

        {/* Navegación */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg
                  transition-colors duration-200
                  ${isActive 
                    ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300' 
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }
                `}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && (
                  <span className="font-medium">{item.name}</span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Footer del Sidebar */}
        {sidebarOpen && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              <p className="font-semibold">Simulador ISO8583</p>
              <p></p>
              <p className="mt-1">© 2026 UCB</p>
            </div>
          </div>
        )}
      </aside>

      {/* Contenido Principal */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/transactions" element={<TransactionPage />} />
            <Route path="/connection" element={<ConnectionPage />} />
            <Route path="/mock-config" element={<MockConfigPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/parse" element={<ParseTracePage />} />
            <Route path="/custom-builder" element={<CustomTransactionBuilder />} />
            <Route path="/templates" element={<TemplatesPage />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

export default App
