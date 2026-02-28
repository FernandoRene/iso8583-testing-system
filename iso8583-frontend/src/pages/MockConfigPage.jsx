import { useState, useEffect } from 'react'
import { mockConfigAPI, handleAPIError } from '../services/api'
import {
  Settings,
  CreditCard,
  Terminal,
  Code,
  Clock,
  Target,
  Save,
  Trash2,
  Power,
  PowerOff,
  CheckCircle,
  XCircle,
  AlertCircle,
  List,
  Zap
} from 'lucide-react'

const TABS = [
  { id: 'response-codes', label: 'Response Codes', icon: Code },
  { id: 'behavior', label: 'Comportamiento', icon: Settings },
  { id: 'scenarios', label: 'Escenarios', icon: Target },
  { id: 'reference', label: 'Referencia', icon: List },
]

export default function MockConfigPage() {
  const [activeTab, setActiveTab] = useState('response-codes')
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [responseCodes, setResponseCodes] = useState({})

  // Formulario Response Codes
  const [panConfig, setPanConfig] = useState({ pan: '', responseCode: '' })
  const [terminalConfig, setTerminalConfig] = useState({ terminalId: '', responseCode: '' })
  const [processingCodeConfig, setProcessingCodeConfig] = useState({ processingCode: '', responseCode: '' })

  // Formulario Behavior
  const [delayConfig, setDelayConfig] = useState({ minDelay: 100, maxDelay: 500 })
  const [successRate, setSuccessRate] = useState(100)

  useEffect(() => {
    loadStatus()
    loadResponseCodes()
  }, [])

  const loadStatus = async () => {
    try {
      const response = await mockConfigAPI.getStatus()
      setStatus(response.data)
    } catch (error) {
      console.error('Error cargando estado:', error)
    }
  }

  const loadResponseCodes = async () => {
    try {
      const response = await mockConfigAPI.getResponseCodes()
      setResponseCodes(response.data.responseCodes || {})
    } catch (error) {
      console.error('Error cargando códigos:', error)
    }
  }

  const handleConfigurePan = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await mockConfigAPI.setResponseCodeForPan(panConfig.pan, panConfig.responseCode)
      alert(`✅ Response code ${panConfig.responseCode} configurado para PAN ${maskPan(panConfig.pan)}`)
      setPanConfig({ pan: '', responseCode: '' })
      await loadStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error: ${errorData.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleConfigureTerminal = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await mockConfigAPI.setResponseCodeForTerminal(terminalConfig.terminalId, terminalConfig.responseCode)
      alert(`✅ Response code ${terminalConfig.responseCode} configurado para Terminal ${terminalConfig.terminalId}`)
      setTerminalConfig({ terminalId: '', responseCode: '' })
      await loadStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error: ${errorData.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleConfigureProcessingCode = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await mockConfigAPI.setResponseCodeForProcessingCode(
        processingCodeConfig.processingCode,
        processingCodeConfig.responseCode
      )
      alert(`✅ Response code ${processingCodeConfig.responseCode} configurado para Processing Code ${processingCodeConfig.processingCode}`)
      setProcessingCodeConfig({ processingCode: '', responseCode: '' })
      await loadStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error: ${errorData.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleConfigureDelay = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await mockConfigAPI.setDelay(delayConfig.minDelay, delayConfig.maxDelay)
      alert(`✅ Delay configurado: ${delayConfig.minDelay}ms - ${delayConfig.maxDelay}ms`)
      await loadStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error: ${errorData.message}`)
    } finally {
      setLoading(false)
    }
  }

const handleConfigureSuccessRate = async (e) => {
  e.preventDefault()
  setLoading(true)
  try {
    // ✅ CONVERTIR de porcentaje (0-100) a decimal (0.0-1.0)
    const successRateDecimal = successRate / 100;

    await mockConfigAPI.setSuccessRate(successRateDecimal)
    alert(`✅ Success rate configurado: ${successRate}%`)
    await loadStatus()
  } catch (error) {
    const errorData = handleAPIError(error)
    alert(`❌ Error: ${errorData.message}`)
  } finally {
    setLoading(false)
  }
}

const handleEnable = async () => {
  setLoading(true);
  try {
    await mockConfigAPI.enable();

    // ✅ ACTUALIZAR ESTADO LOCAL después de habilitar
    setStatus(prev => ({
      ...prev,
      customResponseCodesEnabled: true
    }));

    alert('✅ Custom response codes habilitados');

  } catch (error) {
    const errorData = handleAPIError(error);
    alert(`❌ Error: ${errorData.message}`);
  } finally {
    setLoading(false);
  }
}

  const handleDisable = async () => {
    setLoading(true);
    try {
      await mockConfigAPI.disable();

      // ✅ ACTUALIZAR ESTADO LOCAL después de deshabilitar
      setStatus(prev => ({
        ...prev,
        customResponseCodesEnabled: false
      }));

      alert('✅ Custom response codes deshabilitados');

    } catch (error) {
      const errorData = handleAPIError(error);
      alert(`❌ Error: ${errorData.message}`);
    } finally {
      setLoading(false);
    }
  }

  const handleClearAll = async () => {
    if (!window.confirm('¿Estás seguro de limpiar TODAS las configuraciones?')) return

    setLoading(true)
    try {
      await mockConfigAPI.clearConfig()
      alert('✅ Todas las configuraciones fueron limpiadas')
      setPanConfig({ pan: '', responseCode: '' })
      setTerminalConfig({ terminalId: '', responseCode: '' })
      setProcessingCodeConfig({ processingCode: '', responseCode: '' })
      await loadStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error: ${errorData.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleLoadTestScenarios = async () => {
    if (!window.confirm('¿Cargar escenarios de prueba predefinidos?\n\nEsto sobrescribirá configuraciones existentes.')) return

    setLoading(true)
    try {
      const response = await mockConfigAPI.setupTestScenarios()
      alert('✅ Escenarios de prueba cargados:\n\n' +
        '• 4000000000000051 → 51 (Insufficient funds)\n' +
        '• 4000000000000054 → 54 (Expired card)\n' +
        '• 4000000000000055 → 55 (Incorrect PIN)\n' +
        '• 4000000000000062 → 62 (Restricted card)\n' +
        '• 4000000000000057 → 57 (Transaction not permitted)\n' +
        '• TESTTERM → 91 (Issuer inoperative)\n' +
        '• ERRORTERM → 96 (System malfunction)')
      await loadStatus()
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error: ${errorData.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Configuración Mock
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Configura el comportamiento del simulador para escenarios de prueba
        </p>
      </div>

      {/* Status Card */}
      {status && (
        <div className={`
          rounded-lg shadow p-6
          ${status.customResponseCodesEnabled
            ? 'bg-green-50 dark:bg-green-900/20 border-2 border-green-500'
            : 'bg-gray-50 dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600'}
        `}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {status.customResponseCodesEnabled ? (
                <Power className="w-6 h-6 text-green-600 dark:text-green-400" />
              ) : (
                <PowerOff className="w-6 h-6 text-gray-600 dark:text-gray-400" />
              )}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {status.customResponseCodesEnabled ? 'Configuraciones Activas' : 'Configuraciones Desactivadas'}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {status.customResponseCodesEnabled
                    ? 'El simulador usará los response codes configurados'
                    : 'El simulador usará response codes aleatorios'}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              {status.customResponseCodesEnabled ? (
                <button
                  onClick={handleDisable}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  <PowerOff className="w-4 h-4" />
                  Deshabilitar
                </button>
              ) : (
                <button
                  onClick={handleEnable}
                  disabled={loading}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  <Power className="w-4 h-4" />
                  Habilitar
                </button>
              )}

              <button
                onClick={handleClearAll}
                disabled={loading}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Limpiar Todo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-2 px-6 py-4 font-medium transition-colors
                    ${activeTab === tab.id
                      ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}
                  `}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'response-codes' && (
            <ResponseCodesTab
              panConfig={panConfig}
              setPanConfig={setPanConfig}
              terminalConfig={terminalConfig}
              setTerminalConfig={setTerminalConfig}
              processingCodeConfig={processingCodeConfig}
              setProcessingCodeConfig={setProcessingCodeConfig}
              handleConfigurePan={handleConfigurePan}
              handleConfigureTerminal={handleConfigureTerminal}
              handleConfigureProcessingCode={handleConfigureProcessingCode}
              loading={loading}
              responseCodes={responseCodes}
            />
          )}

          {activeTab === 'behavior' && (
            <BehaviorTab
              delayConfig={delayConfig}
              setDelayConfig={setDelayConfig}
              successRate={successRate}
              setSuccessRate={setSuccessRate}
              handleConfigureDelay={handleConfigureDelay}
              handleConfigureSuccessRate={handleConfigureSuccessRate}
              loading={loading}
              status={status}
            />
          )}

          {activeTab === 'scenarios' && (
            <ScenariosTab
              handleLoadTestScenarios={handleLoadTestScenarios}
              loading={loading}
            />
          )}

          {activeTab === 'reference' && (
            <ReferenceTab responseCodes={responseCodes} />
          )}
        </div>
      </div>
    </div>
  )
}

function ResponseCodesTab({
  panConfig,
  setPanConfig,
  terminalConfig,
  setTerminalConfig,
  processingCodeConfig,
  setProcessingCodeConfig,
  handleConfigurePan,
  handleConfigureTerminal,
  handleConfigureProcessingCode,
  loading,
  responseCodes
}) {
  return (
    <div className="space-y-8">
      {/* Por PAN */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <CreditCard className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Configurar por PAN
          </h3>
        </div>
        <form onSubmit={handleConfigurePan} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                PAN (Primary Account Number)
              </label>
              <input
                type="text"
                value={panConfig.pan}
                onChange={(e) => setPanConfig({ ...panConfig, pan: e.target.value })}
                maxLength="19"
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono"
                placeholder="4000000000000051"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Response Code
              </label>
              <select
                value={panConfig.responseCode}
                onChange={(e) => setPanConfig({ ...panConfig, responseCode: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Seleccionar código</option>
                {Object.entries(responseCodes).map(([code, desc]) => (
                  <option key={code} value={code}>{code} - {desc}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Guardar Configuración
          </button>
        </form>
      </div>

      {/* Por Terminal */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Terminal className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Configurar por Terminal ID
          </h3>
        </div>
        <form onSubmit={handleConfigureTerminal} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Terminal ID
              </label>
              <input
                type="text"
                value={terminalConfig.terminalId}
                onChange={(e) => setTerminalConfig({ ...terminalConfig, terminalId: e.target.value })}
                maxLength="8"
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono"
                placeholder="TESTTERM"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Response Code
              </label>
              <select
                value={terminalConfig.responseCode}
                onChange={(e) => setTerminalConfig({ ...terminalConfig, responseCode: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Seleccionar código</option>
                {Object.entries(responseCodes).map(([code, desc]) => (
                  <option key={code} value={code}>{code} - {desc}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Guardar Configuración
          </button>
        </form>
      </div>

      {/* Por Processing Code */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Code className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Configurar por Processing Code
          </h3>
        </div>
        <form onSubmit={handleConfigureProcessingCode} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Processing Code
              </label>
              <input
                type="text"
                value={processingCodeConfig.processingCode}
                onChange={(e) => setProcessingCodeConfig({ ...processingCodeConfig, processingCode: e.target.value })}
                maxLength="6"
                pattern="[0-9]{6}"
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono"
                placeholder="301099"
              />
              <p className="mt-1 text-xs text-gray-500">6 dígitos (ej: 301099 para balance)</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Response Code
              </label>
              <select
                value={processingCodeConfig.responseCode}
                onChange={(e) => setProcessingCodeConfig({ ...processingCodeConfig, responseCode: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Seleccionar código</option>
                {Object.entries(responseCodes).map(([code, desc]) => (
                  <option key={code} value={code}>{code} - {desc}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Guardar Configuración
          </button>
        </form>
      </div>
    </div>
  )
}

function BehaviorTab({
  delayConfig,
  setDelayConfig,
  successRate,
  setSuccessRate,
  handleConfigureDelay,
  handleConfigureSuccessRate,
  loading,
  status
}) {
  return (
    <div className="space-y-8">
      {/* Delay */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Configurar Delay de Respuesta
          </h3>
        </div>
        <form onSubmit={handleConfigureDelay} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Delay Mínimo (ms)
              </label>
              <input
                type="number"
                value={delayConfig.minDelay}
                onChange={(e) => setDelayConfig({ ...delayConfig, minDelay: parseInt(e.target.value) || 0 })}
                min="0"
                max="5000"
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Delay Máximo (ms)
              </label>
              <input
                type="number"
                value={delayConfig.maxDelay}
                onChange={(e) => setDelayConfig({ ...delayConfig, maxDelay: parseInt(e.target.value) || 0 })}
                min="0"
                max="5000"
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            El simulador esperará un tiempo aleatorio entre el mínimo y máximo antes de responder
          </p>
          {status && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm">
              <p className="text-blue-800 dark:text-blue-200">
                Actual: {status.minResponseTime}ms - {status.maxResponseTime}ms
              </p>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Guardar Delay
          </button>
        </form>
      </div>

      {/* Success Rate */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Configurar Success Rate
          </h3>
        </div>
        <form onSubmit={handleConfigureSuccessRate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Porcentaje de Éxito (%)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                value={successRate}
                onChange={(e) => setSuccessRate(parseInt(e.target.value))}
                min="0"
                max="100"
                className="flex-1"
              />
              <span className="text-2xl font-bold text-primary-600 dark:text-primary-400 w-16 text-right">
                {successRate}%
              </span>
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Porcentaje de transacciones que serán aprobadas (response code 00)
          </p>
          {status && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm">
              <p className="text-blue-800 dark:text-blue-200">
                Actual: {status.successRate}%
              </p>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Guardar Success Rate
          </button>
        </form>
      </div>
    </div>
  )
}

function ScenariosTab({ handleLoadTestScenarios, loading }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-5 h-5 text-primary-600" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Escenarios de Prueba Predefinidos
        </h3>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <p className="text-sm text-blue-800 dark:text-blue-200 mb-4">
          Carga automáticamente un conjunto de escenarios de prueba comunes para validar diferentes códigos de respuesta.
        </p>

        <div className="space-y-2 text-sm font-mono">
          <div className="flex justify-between">
            <span>4000000000000051</span>
            <span className="text-red-600">51 - Insufficient funds</span>
          </div>
          <div className="flex justify-between">
            <span>4000000000000054</span>
            <span className="text-red-600">54 - Expired card</span>
          </div>
          <div className="flex justify-between">
            <span>4000000000000055</span>
            <span className="text-red-600">55 - Incorrect PIN</span>
          </div>
          <div className="flex justify-between">
            <span>4000000000000062</span>
            <span className="text-red-600">62 - Restricted card</span>
          </div>
          <div className="flex justify-between">
            <span>4000000000000057</span>
            <span className="text-red-600">57 - Transaction not permitted</span>
          </div>
          <div className="flex justify-between">
            <span>TESTTERM</span>
            <span className="text-red-600">91 - Issuer inoperative</span>
          </div>
          <div className="flex justify-between">
            <span>ERRORTERM</span>
            <span className="text-red-600">96 - System malfunction</span>
          </div>
        </div>
      </div>

      <button
        onClick={handleLoadTestScenarios}
        disabled={loading}
        className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-lg transition-colors flex items-center justify-center gap-2 font-medium"
      >
        <Zap className="w-5 h-5" />
        Cargar Escenarios de Prueba
      </button>
    </div>
  )
}

function ReferenceTab({ responseCodes }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <List className="w-5 h-5 text-primary-600" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Códigos de Respuesta ISO8583
        </h3>
      </div>

      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 max-h-[600px] overflow-y-auto">
        <div className="space-y-2">
          {Object.entries(responseCodes).map(([code, description]) => (
            <div
              key={code}
              className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg hover:shadow transition-shadow"
            >
              <span className={`
                font-mono font-bold text-lg px-2 py-1 rounded
                ${code === '00'
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}
              `}>
                {code}
              </span>
              <div className="flex-1">
                <p className="text-sm text-gray-900 dark:text-white font-medium">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function maskPan(pan) {
  if (!pan || pan.length < 8) return pan
  return pan.substring(0, 6) + '******' + pan.substring(pan.length - 4)
}