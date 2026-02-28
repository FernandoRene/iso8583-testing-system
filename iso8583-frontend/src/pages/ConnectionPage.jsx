import { useState, useEffect } from 'react'
import { connectionAPI, realConnectionAPI, handleAPIError } from '../services/api'
import {
  Wifi,
  WifiOff,
  Power,
  Activity,
  RefreshCw,
  Trash2,
  Settings,
  CheckCircle,
  XCircle,
  Clock,
  Server,
  AlertCircle,
  Zap
} from 'lucide-react'

export default function ConnectionPage() {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [action, setAction] = useState(null)
  const [keepAliveInterval, setKeepAliveInterval] = useState(5)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [autoRefresh, setAutoRefresh] = useState(false)

  // Cargar estado inicial
  useEffect(() => {
    loadConnectionStatus()
  }, [])

  // Auto-refresh cada 3 segundos
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      loadConnectionStatus(true) // silent refresh
    }, 3000)

    return () => clearInterval(interval)
  }, [autoRefresh])

  const loadConnectionStatus = async (silent = false) => {
    if (!silent) setLoading(true)

    try {
      const response = await connectionAPI.getStatus()
      setStatus(response.data)
      setLastUpdate(new Date())
    } catch (error) {
      console.error('Error cargando estado:', error)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const handleConnect = async () => {
    setAction('connecting')
    try {
      const response = await connectionAPI.connect()
      if (response.data.success) {
        await loadConnectionStatus()
      }
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`Error conectando: ${errorData.message}`)
    } finally {
      setAction(null)
    }
  }

  const handleDisconnect = async () => {
    setAction('disconnecting')
    try {
      await connectionAPI.disconnect()
      await loadConnectionStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`Error desconectando: ${errorData.message}`)
    } finally {
      setAction(null)
    }
  }

  const handleTest = async () => {
    setAction('testing')
    try {
      const response = await connectionAPI.testConnection()
      if (response.data.success) {
        alert('✅ Test de conexión exitoso - Mensaje 0800 procesado correctamente')
      } else {
        alert(`❌ Test de conexión falló: ${response.data.error || 'Error desconocido'}`)
      }
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error en test: ${errorData.message}`)
    } finally {
      setAction(null)
    }
  }

  const handleClearBuffer = async () => {
    if (!window.confirm('¿Estás seguro de limpiar el buffer de requests pendientes?')) return

    setAction('clearing')
    try {
      const response = await connectionAPI.clearBuffer()
      alert(`✅ Buffer limpiado - ${response.data.clearedRequests || 0} requests eliminados`)
      await loadConnectionStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error limpiando buffer: ${errorData.message}`)
    } finally {
      setAction(null)
    }
  }

  const handleConfigureKeepAlive = async () => {
    setAction('configuring')
    try {
      await realConnectionAPI.configureKeepAlive(keepAliveInterval)
      alert(`✅ Keep-alive configurado a ${keepAliveInterval} minutos`)
      await loadConnectionStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error configurando keep-alive: ${errorData.message}`)
    } finally {
      setAction(null)
    }
  }

  const isConnected = status?.connected || status?.channelConnected
  const isActionInProgress = action !== null

  if (loading && !status) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Gestión de Conexión
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Control de conexión al autorizador ISO8583
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Auto-refresh toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded"
            />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Auto-refresh
            </span>
          </label>

          {/* Manual refresh */}
          <button
            onClick={() => loadConnectionStatus()}
            disabled={loading}
            className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <RefreshCw className={`w-5 h-5 text-gray-600 dark:text-gray-300 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status Card Principal */}
      <div className={`
        rounded-lg shadow-lg p-8 transition-all duration-300
        ${isConnected
          ? 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-500'
          : 'bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border-2 border-red-500'}
      `}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {isConnected ? (
              <div className="p-4 bg-green-500 rounded-full">
                <Wifi className="w-8 h-8 text-white" />
              </div>
            ) : (
              <div className="p-4 bg-red-500 rounded-full">
                <WifiOff className="w-8 h-8 text-white" />
              </div>
            )}

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {isConnected ? 'Conectado' : 'Desconectado'}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {status?.host}:{status?.port} · {status?.channelType || 'N/A'}
              </p>
              {lastUpdate && (
                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                  Última actualización: {lastUpdate.toLocaleTimeString('es-BO')}
                </p>
              )}
            </div>
          </div>

          {/* Indicador de pulso */}
          {isConnected && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="w-4 h-4 bg-green-500 rounded-full animate-ping absolute"></div>
                <div className="w-4 h-4 bg-green-500 rounded-full relative"></div>
              </div>
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                Activo
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Panel Izquierdo - Controles */}
        <div className="space-y-6">
          {/* Controles de Conexión */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Power className="w-5 h-5" />
              Controles de Conexión
            </h3>

            <div className="space-y-3">
              {/* Connect */}
              <button
                onClick={handleConnect}
                disabled={isConnected || isActionInProgress}
                className={`
                  w-full py-3 px-4 rounded-lg font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${isConnected || isActionInProgress
                    ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl'
                  }
                `}
              >
                {action === 'connecting' ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Conectando...
                  </>
                ) : (
                  <>
                    <Wifi className="w-5 h-5" />
                    Conectar
                  </>
                )}
              </button>

              {/* Disconnect */}
              <button
                onClick={handleDisconnect}
                disabled={!isConnected || isActionInProgress}
                className={`
                  w-full py-3 px-4 rounded-lg font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${!isConnected || isActionInProgress
                    ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 text-white shadow-lg hover:shadow-xl'
                  }
                `}
              >
                {action === 'disconnecting' ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Desconectando...
                  </>
                ) : (
                  <>
                    <WifiOff className="w-5 h-5" />
                    Desconectar
                  </>
                )}
              </button>

              {/* Test Connection */}
              <button
                onClick={handleTest}
                disabled={!isConnected || isActionInProgress}
                className={`
                  w-full py-3 px-4 rounded-lg font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${!isConnected || isActionInProgress
                    ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl'
                  }
                `}
              >
                {action === 'testing' ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Probando...
                  </>
                ) : (
                  <>
                    <Activity className="w-5 h-5" />
                    Test Conexión (0800)
                  </>
                )}
              </button>

              {/* Clear Buffer */}
              <button
                onClick={handleClearBuffer}
                disabled={isActionInProgress}
                className={`
                  w-full py-3 px-4 rounded-lg font-medium transition-all duration-200
                  flex items-center justify-center gap-2
                  ${isActionInProgress
                    ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-orange-600 hover:bg-orange-700 text-white shadow-lg hover:shadow-xl'
                  }
                `}
              >
                {action === 'clearing' ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Limpiando...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-5 h-5" />
                    Limpiar Buffer
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Configuración Keep-Alive */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configuración Keep-Alive
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Intervalo (minutos)
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={keepAliveInterval}
                  onChange={(e) => setKeepAliveInterval(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  0 para deshabilitar keep-alive
                </p>
              </div>

              <button
                onClick={handleConfigureKeepAlive}
                disabled={isActionInProgress}
                className={`
                  w-full py-2 px-4 rounded-lg font-medium transition-colors
                  flex items-center justify-center gap-2
                  ${isActionInProgress
                    ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-purple-600 hover:bg-purple-700 text-white'
                  }
                `}
              >
                {action === 'configuring' ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Configurando...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Aplicar Configuración
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Panel Derecho - Información */}
        <div className="space-y-6">
          {/* Detalles de Conexión */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Server className="w-5 h-5" />
              Detalles de Conexión
            </h3>

            <div className="space-y-3">
              <DetailRow
                label="Estado"
                value={isConnected ? 'Conectado' : 'Desconectado'}
                icon={isConnected ? CheckCircle : XCircle}
                valueClass={isConnected ? 'text-green-600' : 'text-red-600'}
              />

              <DetailRow
                label="Host"
                value={status?.host || 'N/A'}
              />

              <DetailRow
                label="Puerto"
                value={status?.port || 'N/A'}
              />

              <DetailRow
                label="Tipo de Canal"
                value={status?.channelType || 'N/A'}
              />

              <DetailRow
                label="Channel Connected"
                value={status?.channelConnected ? 'Sí' : 'No'}
                icon={status?.channelConnected ? CheckCircle : XCircle}
                valueClass={status?.channelConnected ? 'text-green-600' : 'text-red-600'}
              />

              <DetailRow
                label="Socket Info"
                value={status?.socketInfo || 'N/A'}
              />

              <DetailRow
                label="Requests Pendientes"
                value={status?.pendingRequestsCount || 0}
                valueClass={status?.pendingRequestsCount > 0 ? 'text-orange-600' : 'text-gray-600'}
              />
            </div>
          </div>

          {/* Último Intento */}
          {status?.lastConnectionAttempt && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Último Intento de Conexión
              </h3>

              <p className="text-sm text-gray-600 dark:text-gray-400">
                {new Date(status.lastConnectionAttempt).toLocaleString('es-BO')}
              </p>
            </div>
          )}

          {/* Último Error */}
          {status?.lastError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-800 dark:text-red-200">Último Error</p>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                    {status.lastError}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Output Keys (si existen) */}
          {status?.outputKeys && status.outputKeys.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Output Keys
              </h3>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {status.outputKeys.map((key, index) => (
                  <div key={index} className="text-sm font-mono text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 p-2 rounded">
                    {key}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function DetailRow({ label, value, icon: Icon, valueClass }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
      <span className="text-sm text-gray-600 dark:text-gray-400">
        {label}:
      </span>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4" />}
        <span className={`text-sm font-medium ${valueClass || 'text-gray-900 dark:text-white'}`}>
          {value}
        </span>
      </div>
    </div>
  )
}