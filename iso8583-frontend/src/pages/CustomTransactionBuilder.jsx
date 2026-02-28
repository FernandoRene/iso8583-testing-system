import { useState } from 'react';
import { transactionsAPI, templatesAPI } from '../services/api';
import { Trash2, Plus, Send, Save, Copy, Eye, EyeOff } from 'lucide-react';

/**
 * CustomTransactionBuilder - Constructor flexible de transacciones ISO8583
 *
 * Permite:
 * - Cargar campos base de cualquier tipo de transacción
 * - Editar cualquier campo
 * - Agregar campos nuevos
 * - Eliminar campos (incluso mandatorios)
 * - Preview hex/ascii
 * - Guardar como template
 * - Enviar con endpoint genérico
 */
export default function CustomTransactionBuilder() {
  const [fields, setFields] = useState({
    '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' }
  });
  const [newFieldNumber, setNewFieldNumber] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  // Templates base predefinidos
  const baseTemplates = {
    EMPTY: {
      name: 'Vacío (Solo MTI)',
      fields: {
        '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' }
      }
    },
    BALANCE_INQUIRY: {
      name: 'Balance Inquiry',
      fields: {
        '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' },
        '2': { name: 'PAN', value: '4152313854147849', description: 'Primary Account Number' },
        '3': { name: 'Processing Code', value: '301099', description: 'Balance Inquiry' },
        '7': { name: 'Transmission DateTime', value: generateDateTime(), description: 'MMDDhhmmss' },
        '11': { name: 'STAN', value: generateSTAN(), description: 'System Trace Audit Number' },
        '12': { name: 'Local Time', value: generateLocalTime(), description: 'hhmmss' },
        '13': { name: 'Local Date', value: generateLocalDate(), description: 'MMDD' },
        '22': { name: 'Entry Mode', value: '051', description: 'POS Entry Mode' },
        '35': { name: 'Track 2', value: '4152313854147849=99121011234567890123', description: 'Track 2 Data' },
        '37': { name: 'RRN', value: generateRRN(), description: 'Retrieval Reference Number' },
        '41': { name: 'Terminal ID', value: 'TERM0001', description: 'Card Acceptor Terminal ID' },
        '42': { name: 'Merchant ID', value: 'MERCHANT001', description: 'Card Acceptor ID' }
      }
    },
    PURCHASE: {
      name: 'Purchase (POS)',
      fields: {
        '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' },
        '2': { name: 'PAN', value: '4152313854147849', description: 'Primary Account Number' },
        '3': { name: 'Processing Code', value: '000000', description: 'Purchase' },
        '4': { name: 'Amount', value: '000000010000', description: 'Transaction Amount' },
        '7': { name: 'Transmission DateTime', value: generateDateTime(), description: 'MMDDhhmmss' },
        '11': { name: 'STAN', value: generateSTAN(), description: 'System Trace Audit Number' },
        '12': { name: 'Local Time', value: generateLocalTime(), description: 'hhmmss' },
        '13': { name: 'Local Date', value: generateLocalDate(), description: 'MMDD' },
        '22': { name: 'Entry Mode', value: '051', description: 'Chip/EMV' },
        '25': { name: 'POS Condition Code', value: '00', description: 'Normal presentment' },
        '35': { name: 'Track 2', value: '4152313854147849=99121011234567890123', description: 'Track 2 Data' },
        '37': { name: 'RRN', value: generateRRN(), description: 'Retrieval Reference Number' },
        '41': { name: 'Terminal ID', value: 'TERM0001', description: 'Card Acceptor Terminal ID' },
        '42': { name: 'Merchant ID', value: 'MERCHANT001', description: 'Card Acceptor ID' },
        '49': { name: 'Currency Code', value: '068', description: 'BOB - Bolivianos' },
        '52': { name: 'PIN Block', value: '0000000000000000', description: 'PIN Data (encrypted)' }
      }
    },
    PURCHASE_ECOMMERCE: {
      name: 'Purchase (E-commerce)',
      fields: {
        '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' },
        '2': { name: 'PAN', value: '4152313854147849', description: 'Primary Account Number' },
        '3': { name: 'Processing Code', value: '000000', description: 'Purchase' },
        '4': { name: 'Amount', value: '000000010000', description: 'Transaction Amount' },
        '7': { name: 'Transmission DateTime', value: generateDateTime(), description: 'MMDDhhmmss' },
        '11': { name: 'STAN', value: generateSTAN(), description: 'System Trace Audit Number' },
        '12': { name: 'Local Time', value: generateLocalTime(), description: 'hhmmss' },
        '13': { name: 'Local Date', value: generateLocalDate(), description: 'MMDD' },
        '14': { name: 'Expiration Date', value: '2903', description: 'YYMM' },
        '22': { name: 'Entry Mode', value: '012', description: 'E-commerce/Manual entry' },
        '25': { name: 'POS Condition Code', value: '59', description: 'E-commerce transaction' },
        '37': { name: 'RRN', value: generateRRN(), description: 'Retrieval Reference Number' },
        '41': { name: 'Terminal ID', value: 'WEBTERM01', description: 'Card Acceptor Terminal ID' },
        '42': { name: 'Merchant ID', value: 'ECOMMERCE001', description: 'Card Acceptor ID' },
        '49': { name: 'Currency Code', value: '068', description: 'BOB - Bolivianos' }
        // NO Track2, NO PIN - típico e-commerce
      }
    },
    CONTACTLESS: {
      name: 'Purchase (Contactless)',
      fields: {
        '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' },
        '2': { name: 'PAN', value: '4152313854147849', description: 'Primary Account Number' },
        '3': { name: 'Processing Code', value: '000000', description: 'Purchase' },
        '4': { name: 'Amount', value: '000000010000', description: 'Transaction Amount' },
        '7': { name: 'Transmission DateTime', value: generateDateTime(), description: 'MMDDhhmmss' },
        '11': { name: 'STAN', value: generateSTAN(), description: 'System Trace Audit Number' },
        '12': { name: 'Local Time', value: generateLocalTime(), description: 'hhmmss' },
        '13': { name: 'Local Date', value: generateLocalDate(), description: 'MMDD' },
        '22': { name: 'Entry Mode', value: '072', description: 'Contactless' },
        '25': { name: 'POS Condition Code', value: '00', description: 'Normal presentment' },
        '37': { name: 'RRN', value: generateRRN(), description: 'Retrieval Reference Number' },
        '41': { name: 'Terminal ID', value: 'TERM0001', description: 'Card Acceptor Terminal ID' },
        '42': { name: 'Merchant ID', value: 'MERCHANT001', description: 'Card Acceptor ID' },
        '49': { name: 'Currency Code', value: '068', description: 'BOB - Bolivianos' }
        // NO PIN para contactless sin CVM
      }
    },
    CASH_ADVANCE: {
      name: 'Cash Advance',
      fields: {
        '0': { name: 'MTI', value: '0200', description: 'Message Type Indicator' },
        '2': { name: 'PAN', value: '4152313854147849', description: 'Primary Account Number' },
        '3': { name: 'Processing Code', value: '011099', description: 'Cash Advance' },
        '4': { name: 'Amount', value: '000000010000', description: 'Transaction Amount' },
        '7': { name: 'Transmission DateTime', value: generateDateTime(), description: 'MMDDhhmmss' },
        '11': { name: 'STAN', value: generateSTAN(), description: 'System Trace Audit Number' },
        '12': { name: 'Local Time', value: generateLocalTime(), description: 'hhmmss' },
        '13': { name: 'Local Date', value: generateLocalDate(), description: 'MMDD' },
        '22': { name: 'Entry Mode', value: '051', description: 'Chip/EMV' },
        '25': { name: 'POS Condition Code', value: '00', description: 'Normal presentment' },
        '35': { name: 'Track 2', value: '4152313854147849=99121011234567890123', description: 'Track 2 Data' },
        '37': { name: 'RRN', value: generateRRN(), description: 'Retrieval Reference Number' },
        '41': { name: 'Terminal ID', value: 'ATM00001', description: 'Card Acceptor Terminal ID' },
        '42': { name: 'Merchant ID', value: 'BANK001', description: 'Card Acceptor ID' },
        '49': { name: 'Currency Code', value: '068', description: 'BOB - Bolivianos' },
        '52': { name: 'PIN Block', value: '0000000000000000', description: 'PIN Data (encrypted)' }
      }
    }
  };

  // Cargar template base
  const loadBaseTemplate = (templateKey) => {
    const template = baseTemplates[templateKey];
    if (template) {
      setFields({ ...template.fields });
      setError(null);
    }
  };

  // Actualizar valor de campo
  const updateField = (fieldNumber, newValue) => {
    setFields(prev => ({
      ...prev,
      [fieldNumber]: {
        ...prev[fieldNumber],
        value: newValue
      }
    }));
  };

  // Agregar campo nuevo
  const addField = () => {
    const fieldNum = newFieldNumber.trim();

    if (!fieldNum) {
      setError('Ingresa un número de campo');
      return;
    }

    if (fields[fieldNum]) {
      setError(`El campo ${fieldNum} ya existe`);
      return;
    }

    setFields(prev => ({
      ...prev,
      [fieldNum]: {
        name: `Campo ${fieldNum}`,
        value: '',
        description: 'Campo personalizado'
      }
    }));

    setNewFieldNumber('');
    setError(null);
  };

  // Eliminar campo
  const removeField = (fieldNumber) => {
    // Confirmar antes de eliminar
    if (!window.confirm(`¿Eliminar campo ${fieldNumber}?`)) {
      return;
    }

    const newFields = { ...fields };
    delete newFields[fieldNumber];
    setFields(newFields);
  };

  // Generar preview hex (simulado)
  const generatePreview = () => {
    const fieldsList = Object.entries(fields)
      .sort(([a], [b]) => parseInt(a) - parseInt(b))
      .map(([num, field]) => `${num}:${field.value}`)
      .join(' | ');

    return `Preview: ${fields['0']?.value || '0200'} con ${Object.keys(fields).length} campos\n${fieldsList}`;
  };

  // Enviar transacción
 const handleSend = async () => {
   setIsSending(true);
   setError(null);
   setResponse(null);

   try {
     // Obtener processing code para determinar tipo de transacción
     const processingCode = fields['3']?.value || '000000';

     // Determinar tipo de transacción basado en processingCode
     let transactionType = 'custom';  // Default

     if (processingCode.startsWith('30')) {
       transactionType = 'BALANCE_INQUIRY';
     } else if (processingCode.startsWith('01')) {
       transactionType = 'CASH_ADVANCE';
     } else if (processingCode.startsWith('40')) {
       transactionType = 'TRANSFER';
     } else if (processingCode.startsWith('00')) {
       transactionType = 'PURCHASE';
     }

     // Construir request con estructura esperada por backend
     const requestData = {
       transactionType: transactionType,  // Usar el tipo mapeado, no FINANCIAL_REQUEST_0200
       // Extraer campos principales del mapa fields
       pan: fields['2']?.value || '',
       processingCode: processingCode,
       transmissionDateTime: fields['7']?.value || '',
       systemTraceAuditNumber: fields['11']?.value || '',
       timeLocalTransaction: fields['12']?.value || '',
       dateLocalTransaction: fields['13']?.value || '',
       posEntryMode: fields['22']?.value || '',
       track2: fields['35']?.value || '',
       retrievalReferenceNumber: fields['37']?.value || '',
       terminalId: fields['41']?.value || '',
       cardAcceptorId: fields['42']?.value || '',
       amount: fields['4']?.value || '0.00',
       // Agregar campo messageType solo si el backend lo necesita
       messageType: 'FINANCIAL_REQUEST_0200',  // Mantener para referencia interna
       // Opcional: incluir todos los campos si el backend lo soporta
       additionalFields: Object.fromEntries(
         Object.entries(fields).map(([num, field]) => [num, field.value])
       )
     };

     console.log('Enviando transacción custom:', {
       transactionType: transactionType,
       processingCode: processingCode,
       pan: requestData.pan
     });

     // Validar campos requeridos
     if (!requestData.pan) {
       throw new Error('PAN (campo 2) es requerido');
     }

     // Usar endpoint genérico del simulador
     const result = await transactionsAPI.processTransaction(requestData);

     setResponse(result.data);

     // Guardar en historial compartido
     try {
       const historyItem = {
         timestamp: new Date().toISOString(),
         transactionType: transactionType,
         formData: requestData,
         ...result.data,
         source: 'custom-builder'
       };

       const existingHistory = JSON.parse(localStorage.getItem('transaction-history') || '[]');
       const newHistory = [historyItem, ...existingHistory].slice(0, 100);
       localStorage.setItem('transaction-history', JSON.stringify(newHistory));
     } catch (err) {
       console.error('Error guardando en historial:', err);
     }

   } catch (err) {
     setError(err.response?.data?.message || err.message);
   } finally {
     setIsSending(false);
   }
 };
  /*
  const handleSend = async () => {
    setIsSending(true);
    setError(null);
    setResponse(null);

    try {
      // Construir request para endpoint genérico
      const requestData = {
        messageType: 'FINANCIAL_REQUEST_0200',
        fields: {}
      };

      // Convertir campos a formato esperado por backend
      Object.entries(fields).forEach(([num, field]) => {
        requestData.fields[num] = field.value;
      });

      console.log('Enviando transacción custom:', requestData);

      // Usar endpoint genérico del simulador
      const result = await transactionsAPI.processTransaction(requestData);

      setResponse(result.data);

      // Guardar en historial compartido
      try {
        const historyItem = {
          timestamp: new Date().toISOString(),
          transactionType: 'custom',
          formData: requestData,
          ...result.data,
          source: 'custom-builder'
        };

        const existingHistory = JSON.parse(localStorage.getItem('transaction-history') || '[]');
        const newHistory = [historyItem, ...existingHistory].slice(0, 100);
        localStorage.setItem('transaction-history', JSON.stringify(newHistory));
      } catch (err) {
        console.error('Error guardando en historial:', err);
      }

    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setIsSending(false);
    }
  };
  */
  // Guardar como template
  const handleSaveTemplate = async () => {
    const templateName = prompt('Nombre del template:');
    if (!templateName) return;

    try {
      const templateFields = {};
      Object.entries(fields).forEach(([num, field]) => {
        templateFields[num] = {
          fieldNumber: parseInt(num),
          value: field.value
        };
      });

      await templatesAPI.create({
        id: templateName.toLowerCase().replace(/\s+/g, '-'),
        name: templateName,
        description: 'Template creado desde Custom Builder',
        transactionType: 'CUSTOM',
        category: 'CUSTOM',
        predefined: false,
        processingCode: fields['3']?.value || '000000',
        fields: templateFields
      });

      alert('✅ Template guardado exitosamente');
    } catch (err) {
      alert('Error guardando template: ' + err.message);
    }
  };

  // Copiar preview
  const copyPreview = () => {
    const preview = generatePreview();
    navigator.clipboard.writeText(preview);
    alert('✅ Preview copiado');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          🛠️ Constructor de Transacciones Custom
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Construye mensajes ISO8583 personalizados con total flexibilidad
        </p>
      </div>

      {/* Selector de Base */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          1. Seleccionar Template Base
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(baseTemplates).map(([key, template]) => (
            <button
              key={key}
              onClick={() => loadBaseTemplate(key)}
              className="px-4 py-3 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-lg text-sm font-medium transition-colors"
            >
              {template.name}
            </button>
          ))}
        </div>
      </div>

      {/* Editor de Campos */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              2. Campos del Mensaje
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {Object.keys(fields).length} campos configurados
            </p>
          </div>

          {/* Agregar Campo */}
          <div className="flex gap-2">
            <input
              type="number"
              value={newFieldNumber}
              onChange={(e) => setNewFieldNumber(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addField()}
              placeholder="Número de campo"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
            <button
              onClick={addField}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Agregar
            </button>
          </div>
        </div>

        {/* Tabla de Campos */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase w-20">
                  Campo
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                  Nombre
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                  Valor
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase w-20">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {Object.entries(fields)
                .sort(([a], [b]) => parseInt(a) - parseInt(b))
                .map(([fieldNumber, field]) => (
                  <tr key={fieldNumber} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-mono font-bold text-gray-900 dark:text-white">
                      {fieldNumber}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                      <div>
                        <div className="font-medium">{field.name}</div>
                        {field.description && (
                          <div className="text-xs text-gray-500 dark:text-gray-500">{field.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={field.value}
                        onChange={(e) => updateField(fieldNumber, e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm font-mono bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => removeField(fieldNumber)}
                        className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        title="Eliminar campo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            3. Preview del Mensaje
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm flex items-center gap-2"
            >
              {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showPreview ? 'Ocultar' : 'Mostrar'}
            </button>
            <button
              onClick={copyPreview}
              className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copiar
            </button>
          </div>
        </div>

        {showPreview && (
          <pre className="bg-gray-900 text-green-400 p-4 rounded-lg text-xs overflow-x-auto font-mono">
            {generatePreview()}
          </pre>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Response */}
      {response && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            4. Respuesta
          </h2>

          <div className={`border-l-4 p-4 rounded ${
            response.successful
              ? 'bg-green-50 dark:bg-green-900/20 border-green-500'
              : 'bg-red-50 dark:bg-red-900/20 border-red-500'
          }`}>
            <div className="flex items-start gap-3">
              <span className="text-2xl">
                {response.successful ? '✅' : '❌'}
              </span>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {response.successful ? 'Transacción Aprobada' : 'Transacción Rechazada'}
                </h3>
                <p className="text-sm mt-1 text-gray-700 dark:text-gray-300">
                  Código: <span className="font-mono font-bold">{response.responseCode}</span>
                </p>
                {response.stan && (
                  <p className="text-sm mt-1 text-gray-700 dark:text-gray-300">
                    STAN: <span className="font-mono">{response.stan}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
              Ver JSON completo
            </summary>
            <pre className="mt-2 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg text-xs overflow-x-auto text-gray-900 dark:text-gray-100">
              {JSON.stringify(response, null, 2)}
            </pre>
          </details>
        </div>
      )}

      {/* Acciones */}
      <div className="flex gap-4">
        <button
          onClick={handleSaveTemplate}
          disabled={Object.keys(fields).length === 0}
          className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Save className="w-5 h-5" />
          Guardar como Template
        </button>

        <button
          onClick={handleSend}
          disabled={isSending || Object.keys(fields).length === 0}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          {isSending ? (
            <>
              <span className="animate-spin">⏳</span>
              Enviando...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Enviar Transacción
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// Helper functions
function generateSTAN() {
  return String(Math.floor(Math.random() * 999999) + 1).padStart(6, '0');
}

function generateRRN() {
  return String(Math.floor(Math.random() * 999999999999) + 1).padStart(12, '0');
}

function generateDateTime() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return month + day + hours + minutes + seconds;
}

function generateLocalTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return hours + minutes + seconds;
}

function generateLocalDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return month + day;
}