import { useState } from 'react';
import { Send, Eye, EyeOff } from 'lucide-react';

export default function CustomTransactionForm({ onSubmit, loading, initialData }) {
  // Extraer todos los campos del template
  const templateFields = initialData?.generatedFields || {};

  const [formData, setFormData] = useState(templateFields);
  const [showAllFields, setShowAllFields] = useState(true);

  const handleChange = (fieldNumber, value) => {
    setFormData(prev => ({ ...prev, [fieldNumber]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Convertir de vuelta al formato esperado
    const submitData = {
      pan: formData['2'],
      processingCode: formData['3'],
      amount: formData['4'],
      terminalId: formData['41'],
      cardAcceptorId: formData['42'],
      // Incluir todos los campos custom
      // customFields: formData
      additionalFields: formData
    };

    onSubmit(submitData);
  };

  // Campos principales (siempre visibles)
  const mainFieldNumbers = ['0', '2', '3', '4', '41', '42'];

  // Campos adicionales
  const additionalFieldNumbers = Object.keys(formData)
    .filter(key => !mainFieldNumbers.includes(key))
    .sort((a, b) => parseInt(a) - parseInt(b));

  // Nombres legibles de campos ISO8583
  const fieldNames = {
    '0': 'MTI',
    '2': 'PAN',
    '3': 'Processing Code',
    '4': 'Amount',
    '6': 'Cardholder Billing Amount',
    '7': 'Transmission Date/Time',
    '11': 'STAN',
    '12': 'Local Time',
    '13': 'Local Date',
    '14': 'Expiration Date',
    '15': 'Settlement Date',
    '18': 'Merchant Type',
    '19': 'Acquiring Country Code',
    '22': 'Entry Mode',
    '25': 'POS Condition Code',
    '32': 'Acquiring Institution ID',
    '35': 'Track 2 Data',
    '37': 'RRN',
    '41': 'Terminal ID',
    '42': 'Card Acceptor ID',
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
      {/* Banner informativo */}
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚡</span>
          <div className="flex-1">
            <h3 className="font-semibold text-yellow-900 dark:text-yellow-100">
              Transacción Custom
            </h3>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              Template cargado con {Object.keys(formData).length} campos. Edita los que necesites.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllFields(!showAllFields)}
            className="px-3 py-1 bg-yellow-200 dark:bg-yellow-800 hover:bg-yellow-300 dark:hover:bg-yellow-700 text-yellow-900 dark:text-yellow-100 rounded-md text-sm flex items-center gap-2"
          >
            {showAllFields ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showAllFields ? 'Ocultar campos' : 'Mostrar todos'}
          </button>
        </div>
      </div>

      {/* Campos principales */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          Campos Principales
        </h4>

        {mainFieldNumbers.map(fieldNumber => (
          formData[fieldNumber] !== undefined && (
            <div key={fieldNumber}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">[{fieldNumber}]</span>{' '}
                {getFieldName(fieldNumber)}
              </label>
              <input
                type="text"
                value={formData[fieldNumber]}
                onChange={(e) => handleChange(fieldNumber, e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
              />
            </div>
          )
        ))}
      </div>

      {/* Campos adicionales (colapsables) */}
      {additionalFieldNumbers.length > 0 && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Campos Adicionales ({additionalFieldNumbers.length})
            </h4>
          </div>

          {showAllFields && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {additionalFieldNumbers.map(fieldNumber => (
                <div key={fieldNumber} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <span className="font-mono text-xs text-blue-600 dark:text-blue-400">[{fieldNumber}]</span>{' '}
                    {getFieldName(fieldNumber)}
                  </label>
                  <input
                    type="text"
                    value={formData[fieldNumber]}
                    onChange={(e) => handleChange(fieldNumber, e.target.value)}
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
        className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            Procesando...
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            Enviar Transacción Custom ({Object.keys(formData).length} campos)
          </>
        )}
      </button>
    </form>
  );
}