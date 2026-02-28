import { CheckCircle, XCircle, AlertCircle, Copy, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export default function ResponseViewer({ response }) {
  const [showRaw, setShowRaw] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!response) return null

  const isSuccess = response.success || response.responseCode === '00'
  const timestamp = new Date(response.timestamp)

  const copyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(response, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {isSuccess ? (
            <CheckCircle className="w-8 h-8 text-green-500" />
          ) : (
            <XCircle className="w-8 h-8 text-red-500" />
          )}
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {isSuccess ? 'Transacción Aprobada' : 'Transacción Rechazada'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {timestamp.toLocaleString('es-BO')}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowRaw(!showRaw)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title={showRaw ? 'Ocultar JSON' : 'Mostrar JSON'}
          >
            {showRaw ? (
              <EyeOff className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            ) : (
              <Eye className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            )}
          </button>
          <button
            onClick={copyToClipboard}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title="Copiar JSON"
          >
            <Copy className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>
      </div>

      {copied && (
        <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-800 dark:text-green-200 text-sm">
          ✓ JSON copiado al portapapeles
        </div>
      )}

      {/* Response Code */}
      {response.responseCode && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              Response Code:
            </span>
            <span className={`
              text-2xl font-bold font-mono
              ${isSuccess ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
            `}>
              {response.responseCode}
            </span>
          </div>
          {response.responseCodeDescription && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {response.responseCodeDescription}
            </p>
          )}
        </div>
      )}

      {/* Error Message */}
      {response.errorMessage && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-800 dark:text-red-200">Error</p>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                {response.errorMessage}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ISO8583 Fields */}
      {response.fields && Object.keys(response.fields).length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Campos ISO8583
          </h3>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-2 max-h-96 overflow-y-auto">
            {Object.entries(response.fields)
              .sort(([a], [b]) => parseInt(a) - parseInt(b))
              .map(([field, value]) => (
                <FieldRow key={field} field={field} value={value} />
              ))}
          </div>
        </div>
      )}

      {/* Balance Info (específico para Balance Inquiry) */}
      {response.balance && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-3">
            Información de Saldo
          </h3>
          <div className="space-y-2">
            {response.balance.accountBalance && (
              <div className="flex justify-between">
                <span className="text-sm text-blue-700 dark:text-blue-300">Saldo Disponible:</span>
                <span className="text-lg font-bold text-blue-900 dark:text-blue-100 font-mono">
                  {response.balance.accountBalance}
                </span>
              </div>
            )}
            {response.balance.accountType && (
              <div className="flex justify-between">
                <span className="text-sm text-blue-700 dark:text-blue-300">Tipo de Cuenta:</span>
                <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  {response.balance.accountType}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Additional Info */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {response.stan && (
          <InfoItem label="STAN" value={response.stan} />
        )}
        {response.rrn && (
          <InfoItem label="RRN" value={response.rrn} />
        )}
        {response.authorizationCode && (
          <InfoItem label="Auth Code" value={response.authorizationCode} />
        )}
        {response.terminalId && (
          <InfoItem label="Terminal ID" value={response.terminalId} />
        )}
      </div>

      {/* Raw JSON */}
      {showRaw && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
            JSON Completo
          </h3>
          <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-xs font-mono max-h-96">
            {JSON.stringify(response, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}

function FieldRow({ field, value }) {
  const fieldName = getFieldName(field)

  return (
    <div className="flex items-start gap-3 text-sm font-mono">
      <span className="text-gray-500 dark:text-gray-400 font-bold min-w-[3rem]">
        {field}:
      </span>
      <span className="text-gray-900 dark:text-white flex-1 break-all">
        {value}
      </span>
      {fieldName && (
        <span className="text-gray-500 dark:text-gray-400 text-xs">
          ({fieldName})
        </span>
      )}
    </div>
  )
}

function InfoItem({ label, value }) {
  return (
    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
      <p className="text-sm font-mono font-medium text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  )
}

function getFieldName(field) {
  const fieldNames = {
    '0': 'MTI',
    '2': 'PAN',
    '3': 'Processing Code',
    '4': 'Amount',
    '7': 'Transmission DateTime',
    '11': 'STAN',
    '12': 'Local Time',
    '13': 'Local Date',
    '32': 'Acquiring Institution ID',
    '35': 'Track 2',
    '37': 'RRN',
    '38': 'Authorization Code',
    '39': 'Response Code',
    '41': 'Terminal ID',
    '42': 'Card Acceptor ID',
    '43': 'Card Acceptor Name',
    '49': 'Currency Code',
    '54': 'Additional Amounts',
    '102': 'From Account',
    '103': 'To Account',
  }

  return fieldNames[field] || ''
}