import { useState, useEffect } from 'react'
import { Send, CreditCard, Terminal, DollarSign, ChevronDown, ChevronRight } from 'lucide-react'
import EntryModeSelector, { usePosCodeForEntryMode, useFieldRequirements } from '../EntryModeSelector'

export default function CashbackForm({ onSubmit, loading, initialData }) {
  const [formData, setFormData] = useState(initialData || {
    pan: '4218281015067172',
    track2: '4218281015067172D29072261831543400000',
    amount: '106.00',
    cashbackAmount: '15.76',
    terminalId: '03209001',
    cardAcceptorId: '000000404260',
  })

  const [additionalFields, setAdditionalFields] = useState({});
  const [showAdditionalFields, setShowAdditionalFields] = useState(false);
  const [mti, setMti] = useState('0100'); // MTI selector

  useEffect(() => {
    if (!initialData?.generatedFields) {
      setAdditionalFields({});
      return;
    }

    const mainFields = ['0', '2', '3', '4', '6', '22', '25', '35', '41', '42', '54'];
    const extra = {};

    Object.entries(initialData.generatedFields).forEach(([key, value]) => {
      if (!mainFields.includes(key)) {
        extra[key] = value;
      }
    });

    setAdditionalFields(extra);
    setShowAdditionalFields(Object.keys(extra).length > 0);
  }, [initialData]);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      // Extraer MTI si viene en generatedFields
      if (initialData.generatedFields?.['0']) {
        setMti(initialData.generatedFields['0']);
      }
    }
  }, [initialData]);

  const [entryMode, setEntryMode] = useState(initialData?.generatedFields?.['22'] || '051')
  const posCode = usePosCodeForEntryMode(entryMode)
  const fieldRequirements = useFieldRequirements(entryMode)

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleAdditionalFieldChange = (fieldNumber, value) => {
    setAdditionalFields(prev => ({
      ...prev,
      [fieldNumber]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault()

    // Construir additionalFields incluyendo MTI
    const finalAdditionalFields = {
      ...additionalFields,
      '0': mti // Agregar MTI seleccionado
    };

    const requestData = {
      ...formData,
      entryMode: entryMode,
      posCode: posCode,
      additionalFields: finalAdditionalFields
    }

    onSubmit(requestData)
  }

  const fieldNames = {
    '6': 'Additional Amounts',
    '7': 'Transmission Date/Time',
    '11': 'STAN',
    '12': 'Local Time',
    '13': 'Local Date',
    '14': 'Expiration Date',
    '15': 'Settlement Date',
    '18': 'Merchant Type',
    '19': 'Acquiring Country Code',
    '32': 'Acquiring Institution ID',
    '37': 'RRN',
    '43': 'Card Acceptor Name/Location',
    '49': 'Currency Code',
    '51': 'Currency Code - Cardholder Billing',
    '52': 'PIN Data',
    '54': 'Additional Amounts (Cashback)',
    '62': 'Private Data'
  };

  const getFieldName = (fieldNumber) => {
    return fieldNames[fieldNumber] || `Campo ${fieldNumber}`;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* MTI Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          MTI (Message Type Indicator)
        </label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              value="0100"
              checked={mti === '0100'}
              onChange={(e) => setMti(e.target.value)}
              className="w-4 h-4 text-amber-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              0100 - Authorization Request
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              value="0200"
              checked={mti === '0200'}
              onChange={(e) => setMti(e.target.value)}
              className="w-4 h-4 text-amber-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              0200 - Financial Transaction
            </span>
          </label>
        </div>
      </div>

      {/* Entry Mode Selector */}
      <EntryModeSelector
        value={entryMode}
        onChange={setEntryMode}
        disabled={loading}
      />

      {/* PAN */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <CreditCard className="w-4 h-4 inline mr-2" />
          PAN (Primary Account Number)
        </label>
        <input
          type="text"
          name="pan"
          value={formData.pan}
          onChange={handleChange}
          maxLength="19"
          pattern="[0-9]{13,19}"
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent
                   font-mono"
          placeholder="4218281015067172"
        />
      </div>

      {/* Track 2 - REQUERIDO */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Track 2 Data *
        </label>
        <input
          type="text"
          name="track2"
          value={formData.track2}
          onChange={handleChange}
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent
                   font-mono"
          placeholder="4218281015067172D29072261831543400000"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Track2 es obligatorio para Cashback (campo 35)
        </p>
      </div>

      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <DollarSign className="w-4 h-4 inline mr-2" />
          Monto de Transacción (BOB)
        </label>
        <input
          type="number"
          name="amount"
          value={formData.amount}
          onChange={handleChange}
          min="0.01"
          step="0.01"
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent
                   font-mono text-lg"
          placeholder="106.00"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Monto total de la transacción (campo 4)
        </p>
      </div>

      {/* Cashback Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <DollarSign className="w-4 h-4 inline mr-2" />
          Monto de Cashback (BOB) *
        </label>
        <input
          type="number"
          name="cashbackAmount"
          value={formData.cashbackAmount}
          onChange={handleChange}
          min="0.01"
          step="0.01"
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-amber-500 focus:border-transparent
                   font-mono text-lg bg-amber-50 dark:bg-amber-900/20"
          placeholder="15.76"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Monto del cashback solicitado - se incluirá en campo 54
        </p>
      </div>

      {/* Terminal ID */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <Terminal className="w-4 h-4 inline mr-2" />
          Terminal ID
        </label>
        <input
          type="text"
          name="terminalId"
          value={formData.terminalId}
          onChange={handleChange}
          maxLength="8"
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent
                   font-mono"
          placeholder="03209001"
        />
      </div>

      {/* Card Acceptor ID */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Card Acceptor ID (Merchant ID)
        </label>
        <input
          type="text"
          name="cardAcceptorId"
          value={formData.cardAcceptorId}
          onChange={handleChange}
          maxLength="15"
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent
                   font-mono"
          placeholder="000000404260"
        />
      </div>

      {/* SECCIÓN CAMPOS ADICIONALES */}
      {Object.keys(additionalFields).length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <button
            type="button"
            onClick={() => setShowAdditionalFields(!showAdditionalFields)}
            className="w-full flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg transition-colors"
          >
            <div className="flex items-center gap-2">
              {showAdditionalFields ? (
                <ChevronDown className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              )}
              <span className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                📋 Campos Adicionales del Template
              </span>
            </div>
            <span className="text-xs bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 px-2 py-1 rounded">
              {Object.keys(additionalFields).length} campos
            </span>
          </button>

          {showAdditionalFields && (
            <div className="mt-3 space-y-3 max-h-96 overflow-y-auto p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              {Object.entries(additionalFields)
                .sort(([a], [b]) => parseInt(a) - parseInt(b))
                .map(([fieldNumber, value]) => (
                  <div key={fieldNumber} className="bg-white dark:bg-gray-700 p-3 rounded border border-gray-200 dark:border-gray-600">
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      <span className="font-mono text-amber-600 dark:text-amber-400">[{fieldNumber}]</span>{' '}
                      {getFieldName(fieldNumber)}
                    </label>
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => handleAdditionalFieldChange(fieldNumber, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
                    />
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Info Box - Campos especiales de Cashback */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-100 mb-2">
          ℹ️ Información de Cashback
        </h4>
        <ul className="text-xs text-amber-800 dark:text-amber-200 space-y-1">
          <li>• Campo 54 se genera automáticamente con el cashback amount</li>
          <li>• Formato campo 54: 0040068D{String(Math.round(parseFloat(formData.cashbackAmount || 0) * 100)).padStart(12, '0')}</li>
          <li>• Campos opcionales: 6 (Additional Amounts), 51 (Billing Currency), 52 (PIN), 62 (Private)</li>
          <li>• Soporta MTI 0100 (Authorization) o 0200 (Financial)</li>
        </ul>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400
                 text-white font-medium py-3 px-4 rounded-lg
                 transition-colors duration-200
                 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            Procesando...
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            Procesar Cashback
            {Object.keys(additionalFields).length > 0 && (
              <span className="text-xs opacity-75">
                (+{Object.keys(additionalFields).length} campos extra)
              </span>
            )}
          </>
        )}
      </button>
    </form>
  )
}