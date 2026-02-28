import { useState, useEffect } from 'react'
import { simulatorAPI, connectionAPI, handleAPIError } from '../services/api'
import { Activity, CheckCircle, XCircle, Clock, Server } from 'lucide-react'

function HomePage() {
  const [systemInfo, setSystemInfo] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSystemData()
    // Actualizar cada 5 segundos
    const interval = setInterval(loadSystemData, 5000)
    return () => clearInterval(interval)
  }, [])

  const loadSystemData = async () => {
    try {
      const [infoRes, statusRes] = await Promise.all([
        simulatorAPI.getSystemInfo(),
        connectionAPI.getStatus()
      ])
      
      setSystemInfo(infoRes.data)
      setConnectionStatus(statusRes.data)
    } catch (error) {
      console.error('Error cargando datos del sistema:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Framework de Testing Automatizado ISO8583
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          .
        </p>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sistema */}
        <StatusCard
          title="Sistema"
          icon={Server}
          status={systemInfo?.mode || 'unknown'}
          details={[
            { label: 'Modo', value: systemInfo?.mode },
            { label: 'Versión', value: systemInfo?.version },
            { label: 'Puerto', value: systemInfo?.serverPort },
          ]}
          color="blue"
        />

        {/* Conexión */}
        <StatusCard
          title="Conexión"
          icon={Activity}
          status={connectionStatus?.connected ? 'connected' : 'disconnected'}
          details={[
            { label: 'Estado', value: connectionStatus?.connected ? 'Conectado' : 'Desconectado' },
            { label: 'Host', value: connectionStatus?.host },
            { label: 'Puerto', value: connectionStatus?.port },
          ]}
          color={connectionStatus?.connected ? 'green' : 'red'}
        />

        {/* Última actualización */}
        <StatusCard
          title="Última Actualización"
          icon={Clock}
          status="active"
          details={[
            { label: 'Hora', value: new Date().toLocaleTimeString('es-BO') },
            { label: 'Fecha', value: new Date().toLocaleDateString('es-BO') },
          ]}
          color="purple"
        />
      </div>

      {/* Capacidades del Sistema */}
      {systemInfo?.capabilities && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Capacidades del Sistema
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CapabilityItem
              label="Simulación Mock"
              enabled={systemInfo.capabilities.mockSimulation}
            />
            <CapabilityItem
              label="Conexión Real"
              enabled={systemInfo.capabilities.realConnection}
            />
            <CapabilityItem
              label="Cambio Dinámico"
              enabled={systemInfo.capabilities.dynamicModeSwitch}
            />
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Acciones Rápidas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickActionButton
            to="/transactions"
            label="Nueva Transacción"
            description="Ejecutar prueba manual"
            color="primary"
          />
          <QuickActionButton
            to="/connection"
            label="Gestionar Conexión"
            description="Conectar/Desconectar"
            color="green"
          />
          <QuickActionButton
            to="/mock-config"
            label="Configurar Mock"
            description="Escenarios de prueba"
            color="purple"
          />
          <QuickActionButton
            to="/dashboard"
            label="Ver Dashboard"
            description="Estadísticas y reportes"
            color="blue"
          />
        </div>
      </div>
    </div>
  )
}

function StatusCard({ title, icon: Icon, status, details, color }) {
  const colorClasses = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300',
    red: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300',
  }

  return (
    <div className={`rounded-lg shadow p-6 ${colorClasses[color]}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Icon className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        {details.map((detail, index) => (
          <div key={index} className="flex justify-between text-sm">
            <span className="opacity-75">{detail.label}:</span>
            <span className="font-medium">{detail.value || 'N/A'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CapabilityItem({ label, enabled }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
      {enabled ? (
        <CheckCircle className="w-5 h-5 text-green-500" />
      ) : (
        <XCircle className="w-5 h-5 text-red-500" />
      )}
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    </div>
  )
}

function QuickActionButton({ to, label, description, color }) {
  const colorClasses = {
    primary: 'bg-primary-600 hover:bg-primary-700',
    green: 'bg-green-600 hover:bg-green-700',
    purple: 'bg-purple-600 hover:bg-purple-700',
    blue: 'bg-blue-600 hover:bg-blue-700',
  }

  return (
    <a
      href={to}
      className={`
        ${colorClasses[color]} 
        text-white rounded-lg p-4 
        transition-colors duration-200
        hover:shadow-lg
      `}
    >
      <h4 className="font-semibold mb-1">{label}</h4>
      <p className="text-sm opacity-90">{description}</p>
    </a>
  )
}

export default HomePage
