import { useState, useEffect } from 'react';
import { parserAPI, templatesAPI, transactionsAPI, simulatorAPI } from '../services/api';

/**
 * ParseTracePage - Herramienta para decodificar/encodear tramas ISO8583
 *
 * Funcionalidades:
 * - Decode: Paste de trama → Decode a campos → Editar → Enviar
 * - Encode: Crear campos desde cero → Generar trama → Enviar
 */
export default function ParseTracePage() {
  // Tab activo
  const [activeTab, setActiveTab] = useState('decode'); // 'decode' | 'encode'

  // Estados compartidos
  const [format, setFormat] = useState('ascii');
  const [packager, setPackager] = useState('iso87ascii');
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  // Estados Decode
  const [rawMessage, setRawMessage] = useState('');
  const [decodedFields, setDecodedFields] = useState(null);
  const [decodedMti, setDecodedMti] = useState('');
  const [isDecoding, setIsDecoding] = useState(false);

  // Estados Encode
  const [encodeMti, setEncodeMti] = useState('0200');
  const [encodeFields, setEncodeFields] = useState({});
  const [encodedMessage, setEncodedMessage] = useState('');
  const [isEncoding, setIsEncoding] = useState(false);

  // 🆕 Modales nuevos
  const [showJsonImportModal, setShowJsonImportModal] = useState(false);
  const [showTemplateSelectModal, setShowTemplateSelectModal] = useState(false);
  const [jsonImportText, setJsonImportText] = useState('');
  const [availableTemplates, setAvailableTemplates] = useState([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // Estados compartidos
  const [isSending, setIsSending] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');



    // Cargar templates cuando se abre el modal
    useEffect(() => {
      if (showTemplateSelectModal) {
        loadAvailableTemplates();
      }
    }, [showTemplateSelectModal]);
  // ============================================================================
  // DECODE FUNCTIONS
  // ============================================================================

  const handleDecode = async () => {
    if (!rawMessage.trim()) {
      setError('Por favor pega una trama para decodificar');
      return;
    }

    setIsDecoding(true);
    setError(null);
    setResponse(null);

    try {
      const result = await parserAPI.decode({
        message: rawMessage.trim(),
        format: format,
        packager: packager
      });

      if (result.data.success) {
        setDecodedFields(result.data.fields);
        setDecodedMti(result.data.mti);
        setError(null);
      } else {
        setError(result.data.errors?.[0] || 'Error decodificando mensaje');
        setDecodedFields(null);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error al decodificar: ' + err.message);
      setDecodedFields(null);
    } finally {
      setIsDecoding(false);
    }
  };

  const handleDecodeFieldChange = (fieldNumber, newValue) => {
    setDecodedFields(prev => ({
      ...prev,
      [fieldNumber]: {
        ...prev[fieldNumber],
        value: newValue
      }
    }));
  };

  // ============================================================================
  // ENCODE FUNCTIONS
  // ============================================================================

  const handleAddField = () => {
    const fieldNumber = prompt('Número de campo (2-128):');
    if (!fieldNumber || isNaN(fieldNumber) || fieldNumber < 2 || fieldNumber > 128) {
      alert('❌ Número de campo inválido');
      return;
    }

    const fieldValue = prompt(`Valor para campo ${fieldNumber}:`);
    if (fieldValue === null) return;

    setEncodeFields(prev => ({
      ...prev,
      [fieldNumber]: fieldValue
    }));
  };

  const handleEncodeFieldChange = (fieldNumber, newValue) => {
    setEncodeFields(prev => ({
      ...prev,
      [fieldNumber]: newValue
    }));
  };

  const handleRemoveField = (fieldNumber) => {
    setEncodeFields(prev => {
      const newFields = { ...prev };
      delete newFields[fieldNumber];
      return newFields;
    });
  };

  const handleEncode = async () => {
    if (Object.keys(encodeFields).length === 0) {
      setError('Agrega al menos un campo para encodear');
      return;
    }

    setIsEncoding(true);
    setError(null);

    try {
      const result = await parserAPI.encode({
        mti: encodeMti,
        fields: encodeFields,
        format: format,
        packager: packager
      });

      if (result.data.success) {
        setEncodedMessage(result.data.message);
        setError(null);
      } else {
        setError(result.data.errors?.[0] || 'Error encodeando mensaje');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error al encodear: ' + err.message);
    } finally {
      setIsEncoding(false);
    }
  };

  const handleLoadTemplate = () => {
    // Campos comunes para un Purchase
    setEncodeMti('0200');
    setEncodeFields({
      '0': '0200',
      '2': '4218283014136073',
      '3': '000000',
      '4': '000000010000',
      '7': new Date().toISOString().replace(/[-:T.Z]/g, '').slice(4, 14),
      '11': String(Math.floor(Math.random() * 999999)).padStart(6, '0'),
      '12': new Date().toTimeString().slice(0, 8).replace(/:/g, ''),
      '13': new Date().toISOString().slice(5, 10).replace('-', ''),
      '32': '123456',
      '37': String(Math.floor(Math.random() * 999999999999)),
      '41': 'TERM0001',
      '42': 'MERCHANT001'
    });
  };

  /**
   * Cargar campos desde JSON
   */
  const handleLoadFromJson = () => {
    try {
      const parsed = JSON.parse(jsonImportText);

      // Si tiene MTI (campo 0), extraerlo
     /* if (parsed['0']) {
        setEncodeMti(parsed['0']);
        delete parsed['0']; // No incluir en fields
      }
     */
      // Validar que sean campos numéricos
      const validFields = {};
      Object.entries(parsed).forEach(([key, value]) => {
        const fieldNum = parseInt(key);
        if (!isNaN(fieldNum) && fieldNum >= 0 && fieldNum <= 128) {
          validFields[key] = String(value);
        }
      });

      if (Object.keys(validFields).length === 0) {
        alert('❌ No se encontraron campos válidos en el JSON');
        return;
      }

      setEncodeFields(validFields);
      setShowJsonImportModal(false);
      setJsonImportText('');
      alert(`✅ ${Object.keys(validFields).length} campos cargados desde JSON`);

    } catch (err) {
      alert('❌ Error parseando JSON: ' + err.message);
    }
  };

  /**
   * Cargar templates disponibles
   */
  const loadAvailableTemplates = async () => {
    setLoadingTemplates(true);
    try {
      const result = await templatesAPI.getAll();
      setAvailableTemplates(result.data || []);
    } catch (err) {
      console.error('Error cargando templates:', err);
      alert('Error cargando templates: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoadingTemplates(false);
    }
  };

  /**
   * Cargar template seleccionado
   */
  const handleLoadFromTemplate = (template) => {
    try {
      // Extraer MTI si existe
      if (template.fields['0']) {
        setEncodeMti(template.fields['0'].value);
      }

      // Cargar todos los campos
      const fields = {};
      Object.entries(template.fields).forEach(([fieldNum, fieldData]) => {
        //if (fieldNum !== '0') { // Excluir MTI
          fields[fieldNum] = fieldData.value;
        //}
      });

      setEncodeFields(fields);
      setShowTemplateSelectModal(false);
      alert(`✅ Template "${template.name}" cargado con ${Object.keys(fields).length} campos`);

    } catch (err) {
      alert('❌ Error cargando template: ' + err.message);
    }
  };

  // ============================================================================
  // SHARED FUNCTIONS
  // ============================================================================

  const getCurrentFields = () => {
    return activeTab === 'decode' ? decodedFields : encodeFields;
  };

  const getCurrentMti = () => {
    return activeTab === 'decode' ? decodedMti : encodeMti;
  };

  const handleSaveAsTemplate = async () => {
    const fields = getCurrentFields();
    if (!fields || Object.keys(fields).length === 0) {
      alert('No hay campos para guardar');
      return;
    }

    if (!templateName.trim()) {
      alert('Por favor ingresa un nombre para el template');
      return;
    }

    try {
      const templateFields = {};

      if (activeTab === 'decode') {
        Object.entries(fields).forEach(([fieldNum, fieldData]) => {
          templateFields[fieldNum] = {
            fieldNumber: parseInt(fieldNum),
            value: fieldData.value
          };
        });
      } else {
        Object.entries(fields).forEach(([fieldNum, value]) => {
          templateFields[fieldNum] = {
            fieldNumber: parseInt(fieldNum),
            value: value
          };
        });
      }

      const templateData = {
        id: templateName.toLowerCase().replace(/\s+/g, '-'),
        name: templateName,
        description: templateDescription || `Template creado desde Parse Trace (${activeTab})`,
        transactionType: 'CUSTOM',
        category: 'CUSTOM',
        predefined: false,
        processingCode: templateFields['3']?.value || '000000',
        fields: templateFields
      };

      await templatesAPI.create(templateData);

      alert('✅ Template guardado exitosamente');
      setShowTemplateModal(false);
      setTemplateName('');
      setTemplateDescription('');
    } catch (err) {
      alert('Error guardando template: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleSendTransaction = async () => {
    const fields = getCurrentFields();
    if (!fields || Object.keys(fields).length === 0) {
      setError('No hay campos para enviar');
      return;
    }

    setIsSending(true);
    setError(null);
    setResponse(null);

    try {
      // Extraer valores de campos
      const messageFields = {};
      if (activeTab === 'decode') {
        Object.entries(fields).forEach(([fieldNum, fieldData]) => {
          messageFields[fieldNum] = fieldData.value;
        });
      } else {
        Object.assign(messageFields, fields);
      }

      const processingCode = messageFields['3'] || '000000';

      // 🆕 Determinar tipo de transacción con detección de CUSTOM
      let transactionType = 'custom';  // Default a CUSTOM
      let endpoint = 'custom';

      if (processingCode.startsWith('30')) {
        transactionType = 'balance-inquiry';
        endpoint = 'balanceInquiry';
      } else if (processingCode.startsWith('01')) {
        transactionType = 'cash-advance';
        endpoint = 'cashAdvance';
      } else if (processingCode.startsWith('40')) {
        transactionType = 'transfer';
        endpoint = 'transfer';
      } else if (processingCode.startsWith('00')) {
        transactionType = 'purchase';
        endpoint = 'purchase';
      }
      // Si no coincide con ninguno → se queda en 'custom'

      // 🆕 Verificar si hay conexión real activa
      let useRealConnection = false;
      try {
        const statusResponse = await fetch('/api/v1/simulator/status');
        const statusData = await statusResponse.json();
        useRealConnection = statusData.mode === 'real' && statusData.connectionStatus?.connected;
        console.log('Estado respuesta backend', statusResponse);
        console.log('Estado de conexión', useRealConnection);
      } catch (err) {
        console.warn('No se pudo verificar modo, usando mock por defecto');
      }

      let result;

      if (useRealConnection) {
        // Modo REAL
        if (transactionType === 'custom') {
          // 🆕 CUSTOM + REAL → usar endpoint genérico processTransaction
          const requestData = {
            transactionType: 'CUSTOM',
            pan: messageFields['2'],
            track2: messageFields['35'],
            amount: messageFields['4'],
            terminalId: messageFields['41'],
            cardAcceptorId: messageFields['42'],
            processingCode: messageFields['3'],
            additionalFields: messageFields  // 🆕 Enviar TODOS los campos
          };

          result = await transactionsAPI.processTransaction(requestData);
        } else {
          // Transacción específica con strategy
          const requestData = {
            pan: messageFields['2'],
            track2: messageFields['35'],
            amount: messageFields['4'],
            terminalId: messageFields['41'],
            cardAcceptorId: messageFields['42'],
            processingCode: messageFields['3']
          };

          result = await transactionsAPI[endpoint](requestData);
        }
      } else {
        // Modo MOCK: siempre usar simulador (funciona para todos los tipos)
        const messageData = {
          messageType: 'FINANCIAL_REQUEST_0200',
          fields: messageFields
        };

        result = await simulatorAPI.sendMessage(messageData);
      }

      setResponse(result.data);

      // Agregar al historial
      try {
        const historyItem = {
          timestamp: new Date().toISOString(),
          transactionType: transactionType,  // 🆕 Ahora puede ser 'custom'
          formData: {
            pan: messageFields['2'],
            track2: messageFields['35'],
            amount: messageFields['4'],
            terminalId: messageFields['41'],
            cardAcceptorId: messageFields['42'],
            processingCode: messageFields['3']
          },
          ...result.data,
          source: `parse-trace-${activeTab}`,
          connectionType: useRealConnection ? 'real' : 'mock'
        };

        const existingHistory = JSON.parse(localStorage.getItem('transaction-history') || '[]');
        const newHistory = [historyItem, ...existingHistory].slice(0, 100);
        localStorage.setItem('transaction-history', JSON.stringify(newHistory));
      } catch (err) {
        console.error('Error guardando en historial:', err);
      }
    } catch (err) {
      setError('Error enviando transacción: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSending(false);
    }
  };

  const handleClear = () => {
    if (activeTab === 'decode') {
      setRawMessage('');
      setDecodedFields(null);
      setDecodedMti('');
    } else {
      setEncodeMti('0200');
      setEncodeFields({});
      setEncodedMessage('');
    }
    setResponse(null);
    setError(null);
  };

  const handleCopyFields = () => {
    const fields = getCurrentFields();
    const fieldsText = JSON.stringify(fields, null, 2);
    navigator.clipboard.writeText(fieldsText);
    alert('✅ Campos copiados al portapapeles');
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(encodedMessage);
    alert('✅ Mensaje copiado al portapapeles');
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          🔍 Parse & Trace
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Decodifica tramas de producción o crea mensajes ISO8583 desde cero
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('decode')}
              className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'decode'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              📥 Decode (Decodificar)
            </button>
            <button
              onClick={() => setActiveTab('encode')}
              className={`py-4 px-6 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'encode'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              📤 Encode (Crear Mensaje)
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* DECODE TAB */}
          {activeTab === 'decode' && (
            <div className="space-y-6">
              {/* Input Section */}
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  1. Pegar Trama
                </h2>

                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Formato
                      </label>
                      <select
                        value={format}
                        onChange={(e) => setFormat(e.target.value)}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="ascii">ASCII</option>
                        <option value="hex">HEX</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Packager
                      </label>
                      <select
                        value={packager}
                        onChange={(e) => setPackager(e.target.value)}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="iso87ascii">ISO 8583 v1987 ASCII</option>
                        <option value="iso87binary">ISO 8583 v1987 Binary</option>
                        <option value="iso93ascii">ISO 8583 v1993 ASCII</option>
                      </select>
                    </div>
                  </div>

                  <textarea
                    value={rawMessage}
                    onChange={(e) => setRawMessage(e.target.value)}
                    placeholder="Pega aquí la trama ISO8583 de producción..."
                    rows={8}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg font-mono text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />

                  <div className="flex gap-3">
                    <button
                      onClick={handleDecode}
                      disabled={isDecoding || !rawMessage.trim()}
                      className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isDecoding ? (
                        <>
                          <span className="animate-spin">⏳</span>
                          Decodificando...
                        </>
                      ) : (
                        <>
                          🔍 Decodificar
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleClear}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
                    >
                      🗑️ Limpiar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ENCODE TAB */}
          {activeTab === 'encode' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  1. Configurar Mensaje
                </h2>

                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        MTI
                      </label>
                      <input
                        type="text"
                        value={encodeMti}
                        onChange={(e) => setEncodeMti(e.target.value)}
                        maxLength={4}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md font-mono w-24 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Formato
                      </label>
                      <select
                        value={format}
                        onChange={(e) => setFormat(e.target.value)}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="ascii">ASCII</option>
                        <option value="hex">HEX</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Packager
                      </label>
                      <select
                        value={packager}
                        onChange={(e) => setPackager(e.target.value)}
                        className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="iso87ascii">ISO 8583 v1987 ASCII</option>
                        <option value="iso87binary">ISO 8583 v1987 Binary</option>
                        <option value="iso93ascii">ISO 8583 v1993 ASCII</option>
                      </select>
                    </div>
                  </div>

                  {/* 🆕 Opciones de carga */}
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={handleAddField}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-2"
                    >
                      ➕ Agregar Campo
                    </button>

                    <button
                      onClick={handleLoadTemplate}
                      className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 flex items-center gap-2"
                    >
                      📋 Template Purchase
                    </button>

                    {/* 🆕 Cargar desde JSON */}
                    <button
                      onClick={() => setShowJsonImportModal(true)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
                    >
                      📄 Cargar desde JSON
                    </button>

                    {/* 🆕 Cargar Template guardado */}
                    <button
                      onClick={() => setShowTemplateSelectModal(true)}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2"
                    >
                      📚 Cargar Template...
                    </button>
                  </div>

                  {/* Campos agregados */}
                  {Object.keys(encodeFields).length > 0 && (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 dark:bg-gray-900 px-4 py-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {Object.keys(encodeFields).length} campos configurados
                        </span>
                        <button
                          onClick={() => setEncodeFields({})}
                          className="text-sm text-red-600 hover:text-red-800 dark:text-red-400"
                        >
                          🗑️ Limpiar todos
                        </button>
                      </div>
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-900">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase w-20">
                              Campo
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                              Valor
                            </th>
                            <th className="px-4 py-3 w-20"></th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {Object.entries(encodeFields)
                            .sort(([a], [b]) => parseInt(a) - parseInt(b))
                            .map(([fieldNumber, value]) => (
                              <tr key={fieldNumber} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-4 py-3 whitespace-nowrap text-sm font-mono font-bold text-gray-900 dark:text-white">
                                  {fieldNumber}
                                </td>
                                <td className="px-4 py-3">
                                  <input
                                    type="text"
                                    value={value}
                                    onChange={(e) => handleEncodeFieldChange(fieldNumber, e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm font-mono bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                  />
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    onClick={() => handleRemoveField(fieldNumber)}
                                    className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                                  >
                                    🗑️
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={handleEncode}
                      disabled={isEncoding || Object.keys(encodeFields).length === 0}
                      className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isEncoding ? (
                        <>
                          <span className="animate-spin">⏳</span>
                          Encodeando...
                        </>
                      ) : (
                        <>
                          🔧 Generar Trama
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleClear}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
                    >
                      🗑️ Limpiar
                    </button>
                  </div>

                  {/* Mensaje encodeado */}
                  {encodedMessage && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                          Trama Generada
                        </label>
                        <button
                          onClick={handleCopyMessage}
                          className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 text-sm"
                        >
                          📋 Copiar
                        </button>
                      </div>
                      <textarea
                        value={encodedMessage}
                        readOnly
                        rows={6}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg font-mono text-sm bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">❌</span>
            <div className="flex-1">
              <h3 className="font-semibold text-red-900 dark:text-red-100">Error</h3>
              <p className="text-red-700 dark:text-red-300 text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Decoded/Encoded Fields */}
      {((activeTab === 'decode' && decodedFields) || (activeTab === 'encode' && Object.keys(encodeFields).length > 0)) && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                2. Campos {activeTab === 'decode' ? 'Decodificados' : 'del Mensaje'}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                MTI: <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{getCurrentMti()}</span>
                {' • '}
                {Object.keys(getCurrentFields()).length} campos
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCopyFields}
                className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 text-sm"
              >
                📋 Copiar JSON
              </button>
              <button
                onClick={() => setShowTemplateModal(true)}
                className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
              >
                💾 Guardar Template
              </button>
            </div>
          </div>

          {/* Tabla de campos */}
          {activeTab === 'decode' && decodedFields && (
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider w-20">
                      Campo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Nombre
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {Object.entries(decodedFields)
                    .sort(([a], [b]) => parseInt(a) - parseInt(b))
                    .map(([fieldNumber, fieldData]) => (
                      <tr key={fieldNumber} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-mono font-bold text-gray-900 dark:text-white">
                          {fieldNumber}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                          {fieldData.name || fieldData.description || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={fieldData.value}
                            onChange={(e) => handleDecodeFieldChange(fieldNumber, e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm font-mono bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Botón Enviar */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleSendTransaction}
              disabled={isSending}
              className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSending ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Enviando...
                </>
              ) : (
                <>
                  🚀 Enviar Transacción
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Response */}
      {response && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            3. Respuesta
          </h2>

          <div className={`border-l-4 p-4 rounded ${
            response.approved
              ? 'bg-green-50 dark:bg-green-900/20 border-green-500'
              : 'bg-red-50 dark:bg-red-900/20 border-red-500'
          }`}>
            <div className="flex items-start gap-3">
              <span className="text-2xl">
                {response.approved ? '✅' : '❌'}
              </span>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {response.approved ? 'Transacción Aprobada' : 'Transacción Rechazada'}
                </h3>
                <p className="text-sm mt-1 text-gray-700 dark:text-gray-300">
                  Código: <span className="font-mono font-bold">{response.responseCode}</span>
                  {response.responseMessage && ` - ${response.responseMessage}`}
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

      {/* Modal Guardar Template */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              💾 Guardar como Template
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nombre del Template *
                </label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Ej: Purchase desde Encode"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Descripción
                </label>
                <textarea
                  value={templateDescription}
                  onChange={(e) => setTemplateDescription(e.target.value)}
                  placeholder="Descripción opcional..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowTemplateModal(false);
                  setTemplateName('');
                  setTemplateDescription('');
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveAsTemplate}
                disabled={!templateName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 Modal Cargar desde JSON */}
      {showJsonImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              📄 Cargar Campos desde JSON
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Pega el JSON con los campos ISO8583
                </label>
                <textarea
                  value={jsonImportText}
                  onChange={(e) => setJsonImportText(e.target.value)}
                  placeholder={`Ejemplo:
      {
        "0": "0200",
        "2": "4218283014136073",
        "3": "000000",
        "4": "000000010000",
        "11": "123456",
        "37": "987654321012"
      }`}
                  rows={12}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md font-mono text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  💡 <strong>Tip:</strong> Puedes copiar el JSON desde el ResponseViewer (requestFields o responseFields) y pegarlo aquí para editar y reenviar.
                </p>
              </div>
            </div>

            <div className="mt-6 flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowJsonImportModal(false);
                  setJsonImportText('');
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancelar
              </button>
              <button
                onClick={handleLoadFromJson}
                disabled={!jsonImportText.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Cargar Campos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 Modal Seleccionar Template */}
      {showTemplateSelectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] flex flex-col">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                📚 Seleccionar Template
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingTemplates ? (
                <div className="flex items-center justify-center py-12">
                  <span className="animate-spin text-3xl">⏳</span>
                  <span className="ml-3 text-gray-600 dark:text-gray-400">Cargando templates...</span>
                </div>
              ) : availableTemplates.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-600 dark:text-gray-400">
                    No hay templates guardados. Crea uno primero desde el tab Decode o desde Templates.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {availableTemplates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => handleLoadFromTemplate(template)}
                      className="text-left p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 dark:text-white">
                            {template.name}
                          </h4>
                          {template.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              {template.description}
                            </p>
                          )}
                          <div className="flex gap-2 mt-2">
                            <span className="text-xs bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded">
                              {template.transactionType}
                            </span>
                            <span className="text-xs bg-blue-200 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded">
                              {Object.keys(template.fields).length} campos
                            </span>
                          </div>
                        </div>
                        <span className="text-2xl ml-3">📋</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={() => setShowTemplateSelectModal(false)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}