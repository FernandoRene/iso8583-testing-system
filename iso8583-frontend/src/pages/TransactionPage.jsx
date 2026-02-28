import { useState, useEffect } from 'react'
import { simulatorAPI, realConnectionAPI, connectionAPI, handleAPIError, transactionsAPI } from '../services/api'
import {
  Send,
  Loader2,
  CheckCircle,
  XCircle,
  Eye,
  Trash2,
  Clock,
  Wifi,
  WifiOff,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  FileText,
  Download,
  Wallet,
  DollarSign,
  RotateCcw
} from 'lucide-react'
import BalanceInquiryForm from '../components/transactions/BalanceInquiryForm'
import CashAdvanceForm from '../components/transactions/CashAdvanceForm'
import PurchaseForm from '../components/transactions/PurchaseForm'
import TransferForm from '../components/transactions/TransferForm'
import AuthorizationForm from '../components/transactions/AuthorizationForm'
import CustomTransactionForm from '../components/transactions/CustomTransactionForm'
import ResponseViewer from '../components/ResponseViewer'
import DepositForm from '../components/transactions/DepositForm'
import CashbackForm from '../components/transactions/CashbackForm'

const TRANSACTION_TYPES = [
  { id: 'balance', label: 'Balance Inquiry', processingCode: '301099', mti: '0200' },
  { id: 'cash-advance', label: 'Cash Advance', processingCode: '011099', mti: '0200' },
  { id: 'purchase', label: 'Purchase', processingCode: '000000', mti: '0200' },
  { id: 'transfer', label: 'Transfer', processingCode: '40xxxx', mti: '0200' },
  { id: 'authorization', label: 'Authorization', processingCode: '000000', mti: '0100' },
    { id: 'deposit', label: 'Deposit', processingCode: '21xxxx', icon: Wallet, color: 'bg-green-600' }, // NUEVO
    { id: 'cashback', label: 'Cashback', processingCode: '090000', icon: DollarSign, color: 'bg-amber-600' }, // NUEVO
  { id: 'custom', label: 'Custom / Other', processingCode: 'CUSTOM', mti: '0200' },
]


// Función para determinar el estado de una transacción
const getTransactionStatus = (item) => {
  // Error de comunicación
  if (!item.responseCode || item.errorMessage) {
    return 'error'
  }

  // Aprobada
  if (item.responseCode === '00' || item.responseCode === '000') {
    return 'approved'
  }

  // Rechazada pero con respuesta válida
  // Códigos comunes de rechazo ISO8583:
  // 05: No honrar, 30: Error de formato, 51: Fondos insuficientes
  // 54: Tarjeta vencida, 55: PIN incorrecto, 91: Emisor no disponible
  const rejectionCodes = ['05', '30', '51', '54', '55', '57', '58', '61', '62', '65', '75', '76', '91', '96']
  if (rejectionCodes.includes(item.responseCode)) {
    return 'rejected'
  }

  // Cualquier otro código que no sea 00
  if (item.responseCode !== '00') {
    return 'rejected'
  }

  return 'approved'
}

// Configuración de límites de almacenamiento
const MAX_HISTORY_ITEMS = 100
const LOCALSTORAGE_WARN_SIZE = 4 * 1024 * 1024  // 4MB (80% de 5MB)
const LOCALSTORAGE_MAX_SIZE = 5 * 1024 * 1024   // 5MB

// Funciones de utilidad para localStorage
const getLocalStorageSize = () => {
  let total = 0
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      total += localStorage[key].length + key.length
    }
  }
  return total
}

const getHistorySize = () => {
  const historyData = localStorage.getItem('transaction-history')
  return historyData ? historyData.length : 0
}


// 🆕 Modal de confirmación de reversa
function ReversalConfirmModal({ transaction, onConfirm, onCancel }) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    await onConfirm();
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
            <RotateCcw className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Confirmar Reversa
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {transaction.transactionType || 'Transaction'}
            </p>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 mb-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">STAN:</span>
            <span className="font-mono font-medium text-gray-900 dark:text-white">
              {transaction.stan}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">RRN:</span>
            <span className="font-mono font-medium text-gray-900 dark:text-white">
              {transaction.rrn}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Monto:</span>
            <span className="font-mono font-medium text-gray-900 dark:text-white">
              {transaction.formData?.amount || 'N/A'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Terminal:</span>
            <span className="font-mono font-medium text-gray-900 dark:text-white">
              {transaction.formData?.terminalId}
            </span>
          </div>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 mb-4">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            ⚠️ Esta acción enviará una reversa (MTI 0400) para anular la transacción original.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                     text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700
                     transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg
                     transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Procesando...
              </>
            ) : (
              <>
                <RotateCcw className="w-4 h-4" />
                Confirmar Reversa
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
export default function TransactionPage() {
  const [selectedType, setSelectedType] = useState('balance')
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState(null)
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('transaction-history')
    return saved ? JSON.parse(saved) : []
  })
  const [useRealConnection, setUseRealConnection] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState(null)
  const [checkingConnection, setCheckingConnection] = useState(false)
  const [storageWarning, setStorageWarning] = useState(false)
  const [loadedTemplate, setLoadedTemplate] = useState(null);
  const [showHistory, setShowHistory] = useState(false);  // 🆕 Agregar esta línea

  // 🆕 Estado para modal de reversa
  const [reversalModalTransaction, setReversalModalTransaction] = useState(null)

  // Verificar estado de conexión al montar y cuando cambia el toggle
  useEffect(() => {
    if (useRealConnection) {
      checkConnectionStatus()
    }
  }, [useRealConnection])

  // 🆕 Leer template del localStorage al montar
  // Leer template del localStorage y mostrar solo si coincide con el tipo seleccionado
  // Leer template del localStorage AL MONTAR y auto-seleccionar tipo
  useEffect(() => {
    const templateData = localStorage.getItem('loaded-template');
    if (!templateData) return;

    try {
      const template = JSON.parse(templateData);
      const fields = template.generatedFields || {};
      const processingCode = fields['3'] || '';
      const mti = fields['0'] || '0200';

      console.log('Template cargado al montar:', { processingCode, mti, fields }); // Debug

      // Determinar tipo y auto-seleccionar
      let templateType = 'custom';
      if (processingCode.startsWith('30')) templateType = 'balance';
      else if (processingCode.startsWith('01')) templateType = 'cash-advance';
      else if (processingCode.startsWith('40')) templateType = 'transfer';
      else if (processingCode.startsWith('21')) templateType = 'deposit'; // NUEVO
      else if (processingCode.startsWith('09')) templateType = 'cashback'; // NUEVO
      else if (processingCode.startsWith('00') && mti === '0100') templateType = 'authorization';
      else if (processingCode.startsWith('00') && mti === '0200') templateType = 'purchase';

      // ✅ Auto-seleccionar el tipo correcto
      setSelectedType(templateType);

      // ✅ Mostrar template
      setLoadedTemplate(template);

      console.log('✅ Template auto-cargado para tipo:', templateType);

    } catch (err) {
      console.error('Error cargando template:', err);
    }
  }, []); // ✅ Array vacío = solo se ejecuta al montar


  // Ocultar/mostrar template según coincida con el tipo seleccionado
  useEffect(() => {
    const templateData = localStorage.getItem('loaded-template');
    if (!templateData) {
      setLoadedTemplate(null);
      return;
    }

    try {
      const template = JSON.parse(templateData);
      const fields = template.generatedFields || {};
      const processingCode = fields['3'] || '';
      const mti = fields['0'] || '0200';

      // Determinar tipo del template
      let templateType = 'custom';
      if (processingCode.startsWith('30')) templateType = 'balance';
      else if (processingCode.startsWith('01')) templateType = 'cash-advance';
      else if (processingCode.startsWith('40')) templateType = 'transfer';
      else if (processingCode.startsWith('21')) templateType = 'deposit'; // NUEVO
      else if (processingCode.startsWith('09')) templateType = 'cashback'; // NUEVO
      else if (processingCode.startsWith('00') && mti === '0100') templateType = 'authorization';
      else if (processingCode.startsWith('00') && mti === '0200') templateType = 'purchase';

      // ✅ Mostrar solo si coincide
      if (selectedType === templateType) {
        setLoadedTemplate(template);
        console.log('✅ Template visible para tipo:', selectedType);
      } else {
        setLoadedTemplate(null); // Ocultar, pero NO eliminar de localStorage
        console.log('⏸️ Template ocultado (esperando tipo:', templateType, ')');
      }

    } catch (err) {
      console.error('Error al cambiar tipo:', err);
    }
  }, [selectedType]); // ✅ Se ejecuta cuando cambia selectedType

  // 🆕 Limpiar template si no coincide con el tipo seleccionado
//   useEffect(() => {
//     if (!loadedTemplate) return;
//
//     const fields = loadedTemplate.generatedFields || {};
//     const processingCode = fields['3'] || '';
//     const mti = fields['0'] || '0200';
//
//     // Determinar el tipo del template
//     let templateType = 'custom';
//     if (processingCode.startsWith('30')) templateType = 'balance';
//     else if (processingCode.startsWith('01')) templateType = 'cash-advance';
//     else if (processingCode.startsWith('40')) templateType = 'transfer';
//     else if (processingCode.startsWith('00') && mti === '0100') templateType = 'authorization';
//     else if (processingCode.startsWith('00') && mti === '0200') templateType = 'purchase';
//
//     // Si el tipo seleccionado NO coincide con el template, limpiar
//     if (selectedType !== templateType) {
//       console.log(`Template de tipo ${templateType} no aplica a ${selectedType}, limpiando...`);
//       clearLoadedTemplate();
//     }
//   }, [selectedType]); // Se ejecuta cada vez que cambia el tipo


  // 🆕 Función para limpiar template cargado
  const clearLoadedTemplate = () => {
    localStorage.removeItem('loaded-template');
    setLoadedTemplate(null);
  };

  // 🆕 Función para cargar datos desde historial
  const handleLoadFromHistory = (historyItem) => {
    try {
      // Construir estructura similar a template
      const templateData = {
        name: `Historial - ${historyItem.transactionType}`,
        transactionType: historyItem.transactionType.toUpperCase(),
        generatedFields: historyItem.requestFields || {}
      };

      // Guardar en localStorage
      localStorage.setItem('loaded-template', JSON.stringify(templateData));
      setLoadedTemplate(templateData);

      // Mapear tipo de transacción
      const processingCode = templateData.generatedFields['3'] || '';
      const mti = templateData.generatedFields['0'] || '0200';

      if (processingCode.startsWith('30')) {
        setSelectedType('balance');
      } else if (processingCode.startsWith('01')) {
        setSelectedType('cash-advance');
      } else if (processingCode.startsWith('40')) {
        setSelectedType('transfer');
      } else if (processingCode.startsWith('21')) {
        setSelectedType('deposit');
      } else if (processingCode.startsWith('09')) {
        setSelectedType('cashback');
      } else if (processingCode.startsWith('00') && mti === '0100') {
        setSelectedType('authorization');
      } else if (processingCode.startsWith('00') && mti === '0200') {
        setSelectedType('purchase');
      } else {
        setSelectedType('custom');
      }

      // Cerrar modal de historial
      setShowHistory(false);

      // Scroll al formulario
      window.scrollTo({ top: 0, behavior: 'smooth' });

      alert('✅ Transacción cargada en el formulario. Puedes editar y reenviar.');

    } catch (err) {
      console.error('Error cargando desde historial:', err);
      alert('❌ Error cargando transacción: ' + err.message);
    }
  };

  // 🆕 Manejar reversa desde historial
  const handleReversalFromHistory = async (transaction) => {
    setReversalModalTransaction(null);
    setLoading(true);
    setResponse(null);

    try {
       const reversalData = {
       pan: transaction.requestFields?.['2'],
       amount: transaction.requestFields?.['4'],
       terminalId: transaction.requestFields?.['41'],
       cardAcceptorId: transaction.requestFields?.['42'],
       additionalFields: {
         originalStan: transaction.stan,
         originalRrn: transaction.rrn
        }
      };

      console.log('📤 Enviando reversa con datos:', reversalData);
      const res = await transactionsAPI.reversal(reversalData);
      setResponse(res.data);

      // Guardar en historial
      const newHistoryEntry = {
        timestamp: new Date().toISOString(),
        transactionType: 'reversal',
        requestFields: reversalData,
        responseCode: res.data.responseCode,
        stan: res.data.stan,
        rrn: res.data.rrn,
        success: res.data.responseCode === '00',
        mti: res.data.mti || '0400'
      };

      setHistory(prev => [newHistoryEntry, ...prev].slice(0, 100));

      alert('✅ Reversa enviada correctamente');
    } catch (error) {
      console.error('Error en reversa:', error);
      alert('❌ Error al enviar reversa: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  // 🆕 Verificar si transacción puede revertirse
  const canReverse = (transaction) => {
    const reversibleTypes = ['purchase', 'cashadvance', 'cash-advance'];

    // 🐛 DEBUG COMPLETO - Expandir en consola para ver todo
    console.log('🔍 FULL DEBUG canReverse:', transaction);

    // Verificar cada campo individualmente
    console.log('🔍 Campos:', {
      transactionType: transaction.transactionType,
      responseCode: transaction.responseCode,
      success: transaction.success,
      mti: transaction.mti,
      timestamp: transaction.timestamp
    });

    const typeMatch = reversibleTypes.includes(transaction.transactionType?.toLowerCase());
    const codeMatch = transaction.responseCode === '00';
    const successMatch = transaction.successful === true;

    console.log('🔍 Validaciones:', {
      typeMatch,
      codeMatch,
      successMatch,
      result: typeMatch && codeMatch && successMatch
    });

    //return typeMatch && codeMatch && successMatch;

    return (
      reversibleTypes.includes(transaction.transactionType?.toLowerCase()) &&
      transaction.responseCode === '00' &&
      transaction.successful
    );
  };

  // 🆕 Convertir fields del template...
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

  // Guardar historial en localStorage con validación
  useEffect(() => {
    if (history.length === 0) {
      localStorage.removeItem('transaction-history')
      return
    }

    try {
      const limitedHistory = history.slice(0, MAX_HISTORY_ITEMS)
      const historyStr = JSON.stringify(limitedHistory)

      const currentSize = getLocalStorageSize()
      const newItemSize = historyStr.length

      if (currentSize + newItemSize > LOCALSTORAGE_MAX_SIZE) {
        console.error('⚠️ localStorage lleno, limpiando automáticamente...')
        const cleanedHistory = history.slice(0, 50)
        localStorage.setItem('transaction-history', JSON.stringify(cleanedHistory))
        setHistory(cleanedHistory)
        alert('⚠️ Historial reducido automáticamente por límite de almacenamiento.\nSe mantienen las últimas 50 transacciones.')
        return
      }

      if (currentSize + newItemSize > LOCALSTORAGE_WARN_SIZE) {
        console.warn('⚠️ localStorage cerca del límite')
      }

      localStorage.setItem('transaction-history', historyStr)

    } catch (e) {
      console.error('Error guardando historial:', e)
      if (e.name === 'QuotaExceededError') {
        alert('⚠️ Almacenamiento lleno. Se limpiará el historial automáticamente.')
        const cleanedHistory = history.slice(0, 50)
        localStorage.setItem('transaction-history', JSON.stringify(cleanedHistory))
        setHistory(cleanedHistory)
      }
    }
  }, [history])


  // 🆕 Auto-refresh del estado de conexión SIEMPRE (cada 5 minutos)
  useEffect(() => {
    // Primera verificación inmediata
    checkConnectionStatus(true)

    // Polling continuo cada 3 segundos
    const interval = setInterval(() => {
      checkConnectionStatus(true) // silent
    }, 3000000)

    return () => clearInterval(interval)
  }, []) // ← Sin dependencias, siempre activo

  // ✅ El toggle es ahora completamente libre e independiente del estado de conexión
  // La validación se hace solo al enviar la transacción

  const checkConnectionStatus = async (silent = false) => {
    if (!silent) setCheckingConnection(true)
    try {
      const response = await connectionAPI.getStatus()
      setConnectionStatus(response.data)
    } catch (error) {
      console.error('Error verificando conexión:', error)
      setConnectionStatus({ connected: false, channelConnected: false })
    } finally {
      if (!silent) setCheckingConnection(false)
    }
  }

  const handleConnect = async () => {
    setCheckingConnection(true)
    try {
      const response = await connectionAPI.connect()
      if (response.data.success) {
        await checkConnectionStatus()
        alert('✅ Conexión establecida exitosamente')
      } else {
        alert('❌ No se pudo conectar: ' + (response.data.error || 'Error desconocido'))
      }
    } catch (error) {
      const errorData = handleAPIError(error)
      alert(`❌ Error conectando: ${errorData.message}`)
    } finally {
      setCheckingConnection(false)
    }
  }

  const handleSubmit = async (formData) => {
    // ✅ Validar conexión si está en modo Real, pero NO bloquear el envío
    if (useRealConnection) {
      const isConnected = connectionStatus?.connected || connectionStatus?.channelConnected

      if (!isConnected) {
        // ✅ SOLO AVISAR, no bloquear
        const shouldContinue = window.confirm(
          '⚠️ ADVERTENCIA: No hay conexión al autorizador real.\n\n' +
          'La transacción será enviada pero probablemente fallará.\n\n' +
          '¿Deseas continuar de todas formas?\n' +
          '(Útil para validar manejo de errores)\n\n' +
          'Presiona "Cancelar" si prefieres conectar primero.'
        )

        if (!shouldContinue) {
          // Usuario canceló, ofrecer conectar
          const shouldConnect = window.confirm(
            '¿Deseas intentar conectar ahora?'
          )

          if (shouldConnect) {
            await handleConnect()
            await checkConnectionStatus()
          }
          return // Salir sin enviar
        }
        // Si shouldContinue es true, continúa con el envío sin conexión
      }
    }

    setLoading(true)
    setResponse(null)

    try {
      let result

      if (useRealConnection) {

        // 🆕 Convertir formData a formato ISO8583 antes de enviar
        const iso8583FormData = convertToISO8583Format(formData)

         // 🆕 Mergear campos: originales del template + editados (editados tienen prioridad)
         const additionalFields = {
           ...(formData.generatedFields || {}),     // Campos originales del template
           ...(formData.additionalFields || {})     // Campos editados (sobrescriben)
         }
        // 🆕 Modo REAL: usar endpoints con strategies
         const transactionAPIs = {
            'balance': () => transactionsAPI.balanceInquiry({
              ...iso8583FormData,
              additionalFields: additionalFields
            }),
            'cash-advance': () => transactionsAPI.cashAdvance({
              ...iso8583FormData,
              additionalFields: additionalFields
            }),
            'purchase': () => transactionsAPI.purchase({
              ...iso8583FormData,
              additionalFields: additionalFields
            }),
            'transfer': () => transactionsAPI.transfer({
              ...iso8583FormData,
              additionalFields: additionalFields
            }),
            'authorization': () => transactionsAPI.authorization({
              ...iso8583FormData,
              additionalFields: additionalFields
            }),

          // AGREGAR ESTOS DOS NUEVOS:
          'deposit': () => transactionsAPI.deposit({
            transactionType: 'DEPOSIT',
            ...iso8583FormData,
            additionalFields: additionalFields
          }),

          'cashback': () => transactionsAPI.cashback({
            transactionType: 'CASHBACK',
            ...iso8583FormData,
            additionalFields: additionalFields
          }),

            'custom': () => {
              const requestData = {
                transactionType: 'CUSTOM',
                pan: iso8583FormData.pan,
                track2: iso8583FormData.track2,
                amount: iso8583FormData.amount,
                terminalId: iso8583FormData.terminalId,
                cardAcceptorId: iso8583FormData.cardAcceptorId,
                additionalFields: formData.additionalFields || formData.generatedFields || {}  // 🆕 Buscar en ambos
              }
              return transactionsAPI.processTransaction(requestData)
            }
          }

        const apiCall = transactionAPIs[selectedType]
        if (apiCall) {
          result = await apiCall()
        } else {
          throw new Error(`Tipo de transacción no soportado: ${selectedType}`)
        }
      } else {
        // Modo MOCK: usar simulador
        const messageData = buildMessageRequest(selectedType, formData)
        result = await simulatorAPI.sendMessage(messageData)
      }

      const { generatedFields, additionalFields, ...cleanFormData } = formData;

      const responseData = {
        ...result.data,
        timestamp: new Date().toISOString(),
        transactionType: selectedType,
        formData: cleanFormData  // ← Solo campos básicos
      }

      setResponse(responseData)

      // Agregar al historial con validación
      setHistory(prev => {
        const newHistory = [responseData, ...prev]

        // Verificar si estamos cerca del límite
        const historySize = getHistorySize()
        if (historySize > LOCALSTORAGE_WARN_SIZE) {
          setStorageWarning(true)
        }

        // Limitar a MAX_HISTORY_ITEMS
        if (newHistory.length > MAX_HISTORY_ITEMS) {
          console.warn(`Historial limitado a ${MAX_HISTORY_ITEMS} items`)
          return newHistory.slice(0, MAX_HISTORY_ITEMS)
        }

        return newHistory
      })

    } catch (error) {
      const errorData = handleAPIError(error)
      setResponse({
        success: false,
        errorMessage: errorData.message,
        timestamp: new Date().toISOString(),
        transactionType: selectedType,
      })
    } finally {
      setLoading(false)
    }
  }

  const exportHistory = () => {
    if (history.length === 0) {
      alert('⚠️ No hay transacciones para exportar')
      return
    }

    const dataStr = JSON.stringify(history, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `transactions-${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.json`
    link.click()
    URL.revokeObjectURL(url)

    alert('✅ Historial exportado exitosamente')
  }
  // 🆕 Función para convertir formData a formato ISO8583
  const convertToISO8583Format = (formData) => {
    const iso8583Data = { ...formData }

    // Convertir amount de decimal (50.00) a ISO8583 (000000005000)
    if (iso8583Data.amount) {
      iso8583Data.amount = formatAmount(iso8583Data.amount)
    }

  // Convertir cashbackAmount de decimal (15.76) a ISO8583 (000000001576)
  if (iso8583Data.cashbackAmount) {
    iso8583Data.cashbackAmount = formatAmount(iso8583Data.cashbackAmount)
  }

    return iso8583Data
  }
  const buildMessageRequest = (type, formData) => {
    // Construir campos base según tipo
    let baseFields = {};

    switch (type) {
      case 'balance':
        baseFields = {
          '2': formData.pan,
          '3': '301099',
          '7': generateTransmissionDateTime(),
          '11': generateSTAN(),
          '12': generateLocalTime(),
          '13': generateLocalDate(),
          '32': formData.cardAcceptorId || '123456',
          '35': formData.track2,
          '37': generateRRN(),
          '41': formData.terminalId,
          '42': formData.cardAcceptorId || 'MERCHANT001',
        };
        break;

      case 'cash-advance':
        baseFields = {
          '2': formData.pan,
          '3': '011099',
          '4': formatAmount(formData.amount),
          '7': generateTransmissionDateTime(),
          '11': generateSTAN(),
          '12': generateLocalTime(),
          '13': generateLocalDate(),
          '32': formData.cardAcceptorId || '123456',
          '35': formData.track2,
          '37': generateRRN(),
          '41': formData.terminalId,
          '42': formData.cardAcceptorId || 'MERCHANT001',
        };
        break;

      case 'purchase':
        baseFields = {
          '2': formData.pan,
          '3': '000000',
          '4': formatAmount(formData.amount),
          '7': generateTransmissionDateTime(),
          '11': generateSTAN(),
          '12': generateLocalTime(),
          '13': generateLocalDate(),
          '32': formData.cardAcceptorId || '123456',
          '35': formData.track2,
          '37': generateRRN(),
          '41': formData.terminalId,
          '42': formData.cardAcceptorId || 'MERCHANT001',
        };
        break;

      case 'transfer':
        baseFields = {
          '2': formData.pan,
          '3': formData.processingCode || '400000',
          '4': formatAmount(formData.amount),
          '7': generateTransmissionDateTime(),
          '11': generateSTAN(),
          '12': generateLocalTime(),
          '13': generateLocalDate(),
          '32': formData.cardAcceptorId || '123456',
          '35': formData.track2,
          '37': generateRRN(),
          '41': formData.terminalId,
          '42': formData.cardAcceptorId || 'MERCHANT001',
          '102': formData.fromAccount,
          '103': formData.toAccount,
        };
        break;

      case 'authorization':
        baseFields = {
          '2': formData.pan,
          '3': '000000',
          '4': formatAmount(formData.amount),
          '7': generateTransmissionDateTime(),
          '11': generateSTAN(),
          '12': generateLocalTime(),
          '13': generateLocalDate(),
          '32': formData.cardAcceptorId || '123456',
          '35': formData.track2,
          '37': generateRRN(),
          '41': formData.terminalId,
          '42': formData.cardAcceptorId || 'MERCHANT001',
        };
        break;

        case 'deposit':
          baseFields = {
            '2': formData.pan,
            '3': formData.processingCode || '210003', // Default: cuenta propia
            '4': formatAmount(formData.amount),
            '7': generateTransmissionDateTime(),
            '11': generateSTAN(),
            '12': generateLocalTime(),
            '13': generateLocalDate(),
            '32': formData.cardAcceptorId || '123456',
            '37': generateRRN(),
            '41': formData.terminalId,
            '42': formData.cardAcceptorId || 'MERCHANT001',
            '103': formData.account, // Cuenta destino
          };
          // Track2 opcional, solo agregar si existe
          if (formData.track2) {
            baseFields['35'] = formData.track2;
          }
          break;

        case 'cashback':
          baseFields = {
            '2': formData.pan,
            '3': '090000',
            '4': formatAmount(formData.amount),
            '7': generateTransmissionDateTime(),
            '11': generateSTAN(),
            '12': generateLocalTime(),
            '13': generateLocalDate(),
            '32': formData.cardAcceptorId || '416686',
            '35': formData.track2,
            '37': generateRRN(),
            '41': formData.terminalId,
            '42': formData.cardAcceptorId || 'MERCHANT001',
          };

          // Campo 54: Additional amounts (cashback)
          if (formData.cashbackAmount) {
            const cashbackFormatted = formatAmount(formData.cashbackAmount);
            baseFields['54'] = '0040068D' + cashbackFormatted; // Formato: AABBCCCDnnnnnnnnnnnn
          }

          // Campo 6: Additional amounts (opcional)
          if (formData.additionalFields?.['6']) {
            baseFields['6'] = formData.additionalFields['6'];
          }
          break;

      default:
        baseFields = {};
    }

    // 🆕 Combinar campos base con additionalFields (additionalFields tiene prioridad)
    const finalFields = {
      ...baseFields,
      ...(formData.additionalFields || {})
    };

    return {
      messageType: type === 'authorization' ? 'FINANCIAL_REQUEST_0100' : 'FINANCIAL_REQUEST_0200',
      fields: finalFields
    };
  }

const clearHistory = () => {
  if (window.confirm('¿Seguro que quieres limpiar todo el historial?')) {
    setHistory([])
    localStorage.removeItem('transaction-history')
    setStorageWarning(false)
    alert('✅ Historial limpiado')
  }
}

  const isConnected = connectionStatus?.connected || connectionStatus?.channelConnected

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Pruebas Manuales de Transacciones
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Ejecuta transacciones ISO8583 en modo Mock o Real
        </p>
      </div>

      {/* Advertencia de almacenamiento */}
      {storageWarning && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex items-start justify-between mb-6">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-800 dark:text-yellow-200">
                Almacenamiento cerca del límite
              </p>
              <p className="text-yellow-700 dark:text-yellow-300 mt-1">
                Tienes {history.length} transacciones guardadas (máximo {MAX_HISTORY_ITEMS}).
                Se recomienda exportar y limpiar el historial.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStorageWarning(false)}
            className="text-yellow-600 dark:text-yellow-400 hover:text-yellow-800"
          >
            ✕
          </button>
        </div>
      )}

      {/* 🆕 Banner de Template Cargado */}
      {loadedTemplate && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 dark:bg-blue-900 p-2 rounded-lg">
              <Download className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-100">
                Template Cargado: {loadedTemplate.templateName}
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Los campos han sido pre-llenados desde el template
              </p>
            </div>
          </div>
          <button
            onClick={clearLoadedTemplate}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm"
          >
            Limpiar
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel Izquierdo - Formulario */}
        <div className="lg:col-span-2 space-y-6">
          {/* Selector de Tipo de Transacción */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Tipo de Transacción
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {TRANSACTION_TYPES.map((type) => (
                <button
                  key={type.id}
                  onClick={() => {
                    setSelectedType(type.id)
                    setResponse(null)
                  }}
                  className={`
                    p-3 rounded-lg border-2 transition-all duration-200
                    ${selectedType === type.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }
                  `}
                >
                  <div className="text-sm font-medium">{type.label}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {type.processingCode}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Toggle Mock/Real + Estado de Conexión */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 space-y-3">
            {/* Toggle */}
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  Usar Conexión Real
                </span>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {useRealConnection
                    ? 'Conectado al autorizador real (172.16.1.211:5105)'
                    : 'Usando simulador mock local (no requiere conexión)'}
                </p>
              </div>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={useRealConnection}
                  onChange={(e) => setUseRealConnection(e.target.checked)}
                  className="sr-only"
                />
                <div
                  className={`
                    w-14 h-8 rounded-full transition-colors duration-200
                    ${useRealConnection
                      ? 'bg-green-500'
                      : 'bg-gray-300 dark:bg-gray-600'}
                  `}
                >
                  <div
                    className={`
                      absolute top-1 left-1 w-6 h-6 bg-white rounded-full
                      transition-transform duration-200
                      ${useRealConnection ? 'translate-x-6' : 'translate-x-0'}
                    `}
                  />
                </div>
              </div>
            </label>

            {/* Indicador de Estado de Conexión - Solo si está en modo Real */}
            {useRealConnection && (
              <div className={`
                flex items-center justify-between p-3 rounded-lg border-2
                ${isConnected
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-500'
                  : 'bg-red-50 dark:bg-red-900/20 border-red-500'}
              `}>
                <div className="flex items-center gap-2">
                  {isConnected ? (
                    <Wifi className="w-5 h-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <WifiOff className="w-5 h-5 text-red-600 dark:text-red-400" />
                  )}
                  <div>
                    <p className={`text-sm font-medium ${isConnected ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'}`}>
                      {isConnected ? 'Autorizador Conectado' : 'Autorizador Desconectado'}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {connectionStatus?.host}:{connectionStatus?.port}
                    </p>
                  </div>
                </div>

                {!isConnected && (
                  <button
                    onClick={handleConnect}
                    disabled={checkingConnection}
                    className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors"
                  >
                    {checkingConnection ? 'Conectando...' : 'Conectar'}
                  </button>
                )}
              </div>
            )}

            {/* Warning si está en Real pero no conectado */}
            {useRealConnection && !isConnected && (
              <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-800 dark:text-yellow-200">
                  <p className="font-medium">Atención</p>
                  <p className="text-xs mt-1">
                    No hay conexión al autorizador. Las transacciones fallarán o el sistema reconectará automáticamente.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Formulario Dinámico */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Datos de la Transacción
            </h2>

            {selectedType === 'balance' && (
              <BalanceInquiryForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={getFormDataFromTemplate()}
              />
            )}

            {selectedType === 'cash-advance' && (
              <CashAdvanceForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={getFormDataFromTemplate()}
              />
            )}

            {selectedType === 'purchase' && (
              <PurchaseForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={getFormDataFromTemplate()}
              />
            )}

            {selectedType === 'transfer' && (
              <TransferForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={getFormDataFromTemplate()}
              />
            )}

            {selectedType === 'authorization' && (
              <AuthorizationForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆝 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={getFormDataFromTemplate()}
              />
            )}

            {selectedType === 'custom' && (
              <CustomTransactionForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={loadedTemplate}
              />
            )}

            {selectedType === 'deposit' && (
              <DepositForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={loadedTemplate}
              />
            )}

            {selectedType === 'cashback' && (
              <CashbackForm
                key={loadedTemplate ? `template-${loadedTemplate.templateId}` : 'default'}  // 🆕 AGREGAR
                onSubmit={handleSubmit}
                loading={loading}
                initialData={loadedTemplate}
              />
            )}
          </div>

          {/* Respuesta */}
          {response && (
            <ResponseViewer response={response} />
          )}
        </div>

        {/* Panel Derecho - Historial */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Historial
              </h2>
              {history.length > 0 && (
                <div className="flex gap-2">
                  <button
                    onClick={exportHistory}
                    className="text-sm text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 flex items-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    Exportar
                  </button>
                  <button
                    onClick={clearHistory}
                    className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Limpiar
                  </button>
                </div>
              )}
            </div>

            {/* Estadísticas del historial */}
            {history.length > 0 && (
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-3 mb-4 text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex gap-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      Total: <span className="font-semibold text-gray-900 dark:text-white">{history.length}</span>
                    </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      Aprobadas: <span className="font-semibold text-green-600">{history.filter(h => getTransactionStatus(h) === 'approved').length}</span>
                    </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      Rechazadas: <span className="font-semibold text-yellow-600">{history.filter(h => getTransactionStatus(h) === 'rejected').length}</span>
                    </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      Errores: <span className="font-semibold text-red-600">{history.filter(h => getTransactionStatus(h) === 'error').length}</span>
                    </span>
                  </div>
                  <span className={`text-xs ${history.length > 80 ? 'text-yellow-600 dark:text-yellow-400 font-semibold' : 'text-gray-500 dark:text-gray-400'}`}>
                    {history.length}/{MAX_HISTORY_ITEMS}
                  </span>
                </div>
              </div>
            )}

            {history.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No hay transacciones aún</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {history.map((item, index) => (
                  <HistoryItem
                    key={index}
                    item={item}
                    onShowResponse={() => {
                      setResponse(item)
                      setShowHistory(false)
                    }}
                    onLoadToForm={handleLoadFromHistory}  // 🆕 Agregar esta prop
                    onReverse={setReversalModalTransaction}  // 🆕 AGREGAR
                    canReverse={canReverse}  // 🆕 AGREGAR
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
            {reversalModalTransaction && (   // ← ELIMINAR desde aquí
              <ReversalConfirmModal
                transaction={reversalModalTransaction}
                onConfirm={() => handleReversalFromHistory(reversalModalTransaction)}
                onCancel={() => setReversalModalTransaction(null)}
              />
            )}
    </div>
  )
}

function HistoryItem({ item, onShowResponse, onLoadToForm, onReverse, canReverse }) {
  const [expanded, setExpanded] = useState(false)
  const [copiedRequest, setCopiedRequest] = useState(false)
  const [copiedResponse, setCopiedResponse] = useState(false)

  // 🐛 DEBUG - Ver si las props llegan
  /*
  console.log('📦 Props de HistoryItem:', {
    hasOnReverse: !!onReverse,
    hasCanReverse: !!canReverse,
    canReverseType: typeof canReverse,
    item: item.transactionType
  });*/

  const status = getTransactionStatus(item)
  const timestamp = new Date(item.timestamp)

  // Colores según estado
  const statusConfig = {
    approved: {
      icon: CheckCircle,
      iconColor: 'text-green-500',
      badgeBg: 'bg-green-100 dark:bg-green-900/30',
      badgeText: 'text-green-700 dark:text-green-400',
      borderColor: 'border-green-300 dark:border-green-700'
    },
    rejected: {
      icon: XCircle,
      iconColor: 'text-yellow-500',
      badgeBg: 'bg-yellow-100 dark:bg-yellow-900/30',
      badgeText: 'text-yellow-700 dark:text-yellow-400',
      borderColor: 'border-yellow-300 dark:border-yellow-700'
    },
    error: {
      icon: XCircle,
      iconColor: 'text-red-500',
      badgeBg: 'bg-red-100 dark:bg-red-900/30',
      badgeText: 'text-red-700 dark:text-red-400',
      borderColor: 'border-red-300 dark:border-red-700'
    }
  }

  const config = statusConfig[status]
  const StatusIcon = config.icon

  const copyToClipboard = async (data, type) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2))
      if (type === 'request') {
        setCopiedRequest(true)
        setTimeout(() => setCopiedRequest(false), 2000)
      } else {
        setCopiedResponse(true)
        setTimeout(() => setCopiedResponse(false), 2000)
      }
    } catch (error) {
      console.error('Error copying to clipboard:', error)
    }
  }

  const toggleExpanded = (e) => {
    e.stopPropagation()
    setExpanded(!expanded)
  }

  return (
    <div className={`w-full rounded-lg border ${config.borderColor} overflow-hidden`}>
      {/* Header - Siempre visible */}
      <div
        className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
        onClick={toggleExpanded}
      >
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            {/* Icono expandir/colapsar */}
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            )}

            <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">
              {item.transactionType?.replace('-', ' ')}
            </span>
          </div>

          {/* Status Icon */}
          <StatusIcon className={`w-4 h-4 ${config.iconColor}`} />
        </div>

        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {timestamp.toLocaleString('es-BO')}
          </div>

          {item.responseCode && (
            <div className="text-xs font-mono">
              <span className={`px-2 py-0.5 rounded ${config.badgeBg} ${config.badgeText}`}>
                {item.responseCode}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Contenido expandible - JSON completo */}
      {expanded && (
        <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-4 space-y-4">
          {/* REQUEST Section */}
          {item.formData && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  📤 REQUEST
                </h4>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    copyToClipboard(item.formData, 'request')
                  }}
                  className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-400 rounded flex items-center gap-1 transition-colors"
                >
                  {copiedRequest ? (
                    <>
                      <Check className="w-3 h-3" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
              <pre className="bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-700 overflow-x-auto text-xs font-mono text-gray-800 dark:text-gray-200">
                {JSON.stringify(item.formData, null, 2)}
              </pre>
            </div>
          )}

          {/* RESPONSE Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                📥 RESPONSE
              </h4>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  copyToClipboard(item, 'response')
                }}
                className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-400 rounded flex items-center gap-1 transition-colors"
              >
                {copiedResponse ? (
                  <>
                    <Check className="w-3 h-3" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copiar
                  </>
                )}
              </button>
            </div>
            <pre className="bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-700 overflow-x-auto text-xs font-mono text-gray-800 dark:text-gray-200">
              {JSON.stringify(item, null, 2)}
            </pre>
          </div>

          {/* 🆕 Quick Actions - Agregado botón Cargar en Formulario */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              STAN: {item.stan || 'N/A'} • {item.mti || 'N/A'}
            </div>
            <div className="flex gap-2">
              {/* 🆕 Botón Cargar en Formulario */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onLoadToForm(item)
                }}
                className="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded flex items-center gap-1 transition-colors"
              >
                🔄 Cargar en Formulario
              </button>
               {/* 🆕 Botón Revertir (solo si es reversible) */}
                {canReverse && canReverse(item) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onReverse(item)
                    }}
                    className="px-3 py-1 text-xs bg-yellow-600 hover:bg-yellow-700 text-white rounded flex items-center gap-1 transition-colors"
                    title="Revertir transacción"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Revertir
                  </button>
                )}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onShowResponse()
                }}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                Ver en ResponseViewer →
              </button>
            </div>
          </div>
        </div>
        )}
    </div>
  )
}


// Helper functions
function generateSTAN() {
  return String(Math.floor(Math.random() * 999999) + 1).padStart(6, '0')
}

function generateRRN() {
  return String(Math.floor(Math.random() * 999999999999) + 1).padStart(12, '0')
}

function generateTransmissionDateTime() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  return month + day + hours + minutes + seconds
}

function generateLocalTime() {
  const now = new Date()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  return hours + minutes + seconds
}

function generateLocalDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return month + day
}

function formatAmount(amount) {
  const cents = Math.floor(parseFloat(amount) * 100)
  return String(cents).padStart(12, '0')
}