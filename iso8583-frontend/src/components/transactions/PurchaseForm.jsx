import { useState, useEffect } from 'react'
import { Send, CreditCard, Terminal, ShoppingCart, ChevronDown, ChevronRight } from 'lucide-react'
import EntryModeSelector, { usePosCodeForEntryMode, useFieldRequirements } from '../EntryModeSelector'
import CurrencySelector from '../CurrencySelector'

export default function PurchaseForm({ onSubmit, loading, initialData }) {
  const [formData, setFormData] = useState(initialData || {
    pan: '4000000000000002',
    track2: '',
    amount: '50.00',
    terminalId: 'TERM0001',
    cardAcceptorId: 'MERCHANT001',
  })

  // 🆕 Estados para campos de moneda
  const [transactionCurrency, setTransactionCurrency] = useState('068')
  const [acquiringCountry, setAcquiringCountry] = useState('068')
  const [settlementAmount, setSettlementAmount] = useState('')
  const [settlementCurrency, setSettlementCurrency] = useState('840')

  // 🆕 Estado para campos adicionales del template
  const [additionalFields, setAdditionalFields] = useState({});
  const [showAdditionalFields, setShowAdditionalFields] = useState(false);

  // 🆕 useEffect para extraer campos adicionales cuando cambia initialData
    useEffect(() => {
      if (!initialData?.generatedFields) {
        setAdditionalFields({});
        return;
      }

      // Extraer campos que NO están en el formulario principal
      const mainFields = ['0', '2', '3', '4', '22', '25', '35', '41', '42'];
      const extra = {};

      Object.entries(initialData.generatedFields).forEach(([key, value]) => {
        if (!mainFields.includes(key)) {
          extra[key] = value;
        }
      });

      setAdditionalFields(extra);
      setShowAdditionalFields(Object.keys(extra).length > 0); // Auto-expandir
    }, [initialData]);

    // 🆕 useEffect para actualizar formData cuando cambia initialData
    useEffect(() => {
      if (initialData) {
        setFormData(initialData);
      }
    }, [initialData]);
// 🔍 DEBUG
console.log('🔍 DEBUG PurchaseForm:');
console.log('initialData:', initialData);
console.log('additionalFields:', additionalFields);
console.log('Cantidad campos adicionales:', Object.keys(additionalFields).length);

// 🆕 Convertir fields del template a formato de formulario
const getFormDataFromTemplate = () => {
  if (!loadedTemplate || !loadedTemplate.generatedFields) return null;

  const fields = loadedTemplate.generatedFields;

  // Convertir amount de formato ISO8583 (12 dígitos sin decimal) a decimal
  const convertAmount = (amountStr) => {
    if (!amountStr) return '';
    const cents = parseInt(amountStr);
    return (cents / 100).toFixed(2);
  };

  return {
    pan: fields['2'] || '',
    track2: fields['35'] || '',
    amount: convertAmount(fields['4']) || '',
    terminalId: fields['41'] || '',
    cardAcceptorId: fields['42']?.trim() || '',
    account: fields['102'] || '',
    processingCode: fields['3'] || '',
    entryMode: fields['22'] || '051',
    posCode: fields['25'] || '00',
    generatedFields: fields  // 🆕 AGREGAR ESTA LÍNEA
  };
};
  // 🆕 Estado para campos adicionales del template
  /*
  const [additionalFields, setAdditionalFields] = useState(() => {
    if (!initialData?.generatedFields) return {};

    // Extraer campos que NO están en el formulario principal
    const mainFields = ['0', '2', '3', '4', '22', '25', '35', '41', '42'];
    const extra = {};

    Object.entries(initialData.generatedFields).forEach(([key, value]) => {
      if (!mainFields.includes(key)) {
        extra[key] = value;
      }
    });

    return extra;
  });
*/
/*
  const [showAdditionalFields, setShowAdditionalFields] = useState(
    Object.keys(additionalFields).length > 0  // Auto-expandir si hay campos
  );
*/
  // Estado para Entry Mode
  const [entryMode, setEntryMode] = useState(initialData?.generatedFields?.['22'] || '051')
  const posCode = usePosCodeForEntryMode(entryMode)
  const fieldRequirements = useFieldRequirements(entryMode)

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  // 🆕 Manejar cambios en campos adicionales
  const handleAdditionalFieldChange = (fieldNumber, value) => {
    setAdditionalFields(prev => ({
      ...prev,
      [fieldNumber]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault()

    // 🆕 Construir campos de moneda para additionalFields
    const currencyFields = {
      '49': transactionCurrency,
      '19': acquiringCountry,
    };

    // Agregar settlement solo si moneda es internacional
    if (transactionCurrency !== '068' && transactionCurrency !== '840') {
      if (settlementAmount) {
        // Convertir settlement amount a formato ISO8583 (12 dígitos)
        const settlementCents = Math.round(parseFloat(settlementAmount) * 100);
        currencyFields['6'] = String(settlementCents).padStart(12, '0');
      }
      if (settlementCurrency) {
        currencyFields['51'] = settlementCurrency;
      }
    }


    // Construir request con entry mode, posCode Y campos adicionales
    const requestData = {
      ...formData,
      entryMode: entryMode,
      posCode: posCode,
      additionalFields: {
      ...additionalFields, // 🆕 Incluir campos extra
      ...currencyFields
      }
    }

    // Solo enviar track2 si es requerido y tiene valor
    if (!fieldRequirements.track2 || !requestData.track2) {
      delete requestData.track2
    }

    onSubmit(requestData)
  }

  // 🆕 Nombres de campos ISO8583
  const fieldNames = {
    '6': 'Cardholder Billing Amount',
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
    '62': 'Private Data',
    '102': 'Account Identification 1',
    '103': 'Account Identification 2'
  };

  const getFieldName = (fieldNumber) => {
    return fieldNames[fieldNumber] || `Campo ${fieldNumber}`;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
          placeholder="4000000000000002"
        />
      </div>

      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <ShoppingCart className="w-4 h-4 inline mr-2" />
          Monto de Compra (BOB)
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
          placeholder="50.00"
        />
      </div>

        {/* 🆕 Currency Selector */}
        <CurrencySelector
          transactionCurrency={transactionCurrency}
          onTransactionCurrencyChange={setTransactionCurrency}
          acquiringCountry={acquiringCountry}
          onAcquiringCountryChange={setAcquiringCountry}
          amount={formData.amount}
          settlementAmount={settlementAmount}
          onSettlementAmountChange={setSettlementAmount}
          settlementCurrency={settlementCurrency}
          onSettlementCurrencyChange={setSettlementCurrency}
          disabled={loading}
        />

      {/* Track 2 - CONDICIONAL */}
      {fieldRequirements.track2 && (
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
            placeholder="4000000000000002=25121011234567890123"
          />
        </div>
      )}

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
          placeholder="TERM0001"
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
          placeholder="MERCHANT001"
        />
      </div>

      {/* 🆕 SECCIÓN CAMPOS ADICIONALES DEL TEMPLATE */}
      {Object.keys(additionalFields).length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <button
            type="button"
            onClick={() => setShowAdditionalFields(!showAdditionalFields)}
            className="w-full flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
          >
            <div className="flex items-center gap-2">
              {showAdditionalFields ? (
                <ChevronDown className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              )}
              <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                📋 Campos Adicionales del Template
              </span>
            </div>
            <span className="text-xs bg-blue-200 dark:bg-blue-800 text-blue-900 dark:text-blue-100 px-2 py-1 rounded">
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
                      <span className="font-mono text-blue-600 dark:text-blue-400">[{fieldNumber}]</span>{' '}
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

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400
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
            Procesar Compra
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