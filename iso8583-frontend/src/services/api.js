import axios from 'axios';

// Configuración base de Axios
const api = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para logging de requests (útil para debugging)
api.interceptors.request.use(
  (config) => {
    console.log(`🚀 ${config.method.toUpperCase()} ${config.url}`, config.data);
    return config;
  },
  (error) => {
    console.error('❌ Request error:', error);
    return Promise.reject(error);
  }
);

// Interceptor para logging de responses
api.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.config.method.toUpperCase()} ${response.config.url}`, response.data);
    return response;
  },
  (error) => {
    console.error('❌ Response error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// ================================
// SIMULATOR APIs (EXISTENTES)
// ================================

export const simulatorAPI = {
  // Enviar mensaje ISO8583
  sendMessage: (messageData) =>
    api.post('/simulator/send', messageData),

  // Forzar mensaje mock
  sendMockMessage: (messageData) =>
    api.post('/simulator/mock', messageData),

  // Obtener modo actual
  getCurrentMode: () =>
    api.get('/simulator/mode'),

  // Cambiar modo (mock/real/hybrid)
  changeMode: (mode) =>
    api.post(`/simulator/mode/${mode}`),

  // Estado del simulador
  getStatus: () =>
    api.get('/simulator/status'),

  // Configuración
  getConfig: () =>
    api.get('/simulator/config'),

  // Health check
  healthCheck: () =>
    api.get('/simulator/health'),

  // Tipos de mensaje disponibles
  getMessageTypes: () =>
    api.get('/simulator/message-types'),

  // Template de mensaje
  getMessageTemplate: (messageType) =>
    api.get(`/simulator/message-template/${messageType}`),

  // Info del sistema
  getSystemInfo: () =>
    api.get('/simulator/info'),
};

// ================================
// CONNECTION APIs (EXISTENTES)
// ================================

export const connectionAPI = {
  // Conectar manualmente
  connect: () =>
    api.post('/connection/connect'),

  // Desconectar
  disconnect: () =>
    api.post('/connection/disconnect'),

  // Estado de conexión
  getStatus: () =>
    api.get('/connection/status'),

  // Test de conexión
  testConnection: () =>
    api.post('/connection/test'),

  // Limpiar buffer
  clearBuffer: () =>
    api.post('/connection/clear-buffer'),
};

// ================================
// MOCK CONFIGURATION APIs (EXISTENTES)
// ================================

export const mockConfigAPI = {
  // Configurar código de respuesta por PAN
  setResponseCodeForPan: (pan, responseCode) =>
    api.post('/mock-config/response-code/pan', null, {
      params: { pan, responseCode }
    }),

  // Configurar código de respuesta por Terminal
  setResponseCodeForTerminal: (terminalId, responseCode) =>
    api.post('/mock-config/response-code/terminal', null, {
      params: { terminalId, responseCode }
    }),

  // Configurar código de respuesta por Processing Code
  setResponseCodeForProcessingCode: (processingCode, responseCode) =>
    api.post('/mock-config/response-code/processing-code', null, {
      params: { processingCode, responseCode }
    }),

  // Configurar delay
  setDelay: (minDelay, maxDelay) =>
    api.post('/mock-config/delay', null, {
      params: { minDelay, maxDelay }
    }),

  // Configurar tasa de éxito
  setSuccessRate: (successRate) =>
    api.post('/mock-config/success-rate', null, {
      params: { successRate }
    }),

  // Habilitar custom response codes
  enable: () =>
    api.post('/mock-config/custom-codes/toggle?enabled=true'),

  // Deshabilitar custom response codes
  disable: () =>
    api.post('/mock-config/custom-codes/toggle?enabled=false'),

  // Limpiar configuraciones
  clearConfig: () =>
    api.post('/mock-config/clear'),

  // Estado de configuración mock
  getStatus: () =>
    api.get('/mock-config/status'),

  // Configurar escenarios de prueba predefinidos
  setupTestScenarios: () =>
    api.post('/mock-config/test-scenarios'),

  // Lista de códigos de respuesta disponibles
  getResponseCodes: () =>
    api.get('/mock-config/response-codes'),
};

// ================================
// REAL CONNECTION APIs (EXISTENTES)
// ================================

export const realConnectionAPI = {
  // Conectar al autorizador
  connect: () =>
    api.post('/real-connection/connect'),

  // Desconectar
  disconnect: () =>
    api.post('/real-connection/disconnect'),

  // Estado de conexión real
  getStatus: () =>
    api.get('/real-connection/status'),

  // Test de conexión con 0800
  testConnection: () =>
    api.post('/real-connection/test'),

  // Balance Inquiry directo
  balanceInquiry: (data) =>
    api.post('/real-connection/balance-inquiry', data),

  // Enviar mensaje RAW
  sendRawMessage: (fields) =>
    api.post('/real-connection/send-raw', { fields }),

  // Limpiar buffer
  clearBuffer: () =>
    api.post('/real-connection/clear-buffer'),

  // Deshabilitar keep-alive
  disableKeepAlive: () =>
    api.post('/real-connection/disable-keepalive'),

  // Configurar keep-alive
  configureKeepAlive: (intervalMinutes) =>
    api.post('/real-connection/configure-keepalive', null, {
      params: { intervalMinutes }
    }),
};

// ================================
// TRANSACTIONS APIs
// ================================

export const transactionsAPI = {

  /**
    * Transacción customizada
    */
  processTransaction: (data) =>
    api.post('/transactions/process', data),

  /**
   * Balance Inquiry
   */
  balanceInquiry: (data) =>
    api.post('/transactions/balance-inquiry', data),

  /**
   * Cash Advance
   */
  cashAdvance: (data) =>
    api.post('/transactions/cash-advance', data),

  /**
   * Purchase
   */
  purchase: (data) =>
    api.post('/transactions/purchase', data),

  /**
   * Transfer
   */
  transfer: (data) =>
    api.post('/transactions/transfer', data),

  /**
   * Reversal
   */
  reversal: (data) =>
    api.post('/transactions/reversal', data),

  /**
   * Authorization
   */
  authorization: (data) =>
    api.post('/transactions/authorization', data),

    /**
     * Deposit
     */
    deposit: (data) =>
      api.post('/transactions/deposit', data),

    /**
     * Cashback
     */
    cashback: (data) =>
      api.post('/transactions/cashback', data),

  /**
   * Status del servicio
   */
  status: () =>
    api.get('/transactions/status'),

  /**
   * Servicio listo
   */
  ready: () =>
    api.get('/transactions/ready'),
};

// ================================
// ⭐ PARSER APIs (NUEVO)
// ================================

export const parserAPI = {
  /**
   * Decodifica trama ISO8583 a campos legibles
   * @param {Object} data - { message, format, packager }
   */
  decode: (data) =>
    api.post('/parser/decode', data),

  /**
   * Codifica campos a trama ISO8583
   * @param {Object} data - { fields: { mti, 2, 3, ... }, packager }
   */
  encode: (data) =>
    api.post('/parser/encode', data),

  /**
   * Pretty print de mensaje ISO8583
   * @param {Object} data - { fields: { mti, 2, 3, ... }, packager }
   */
  prettyPrint: (data) =>
    api.post('/parser/pretty-print', data),

  /**
   * Lista packagers disponibles
   */
  listPackagers: () =>
    api.get('/parser/packagers'),

  /**
   * Diagnósticos de packager
   */
  diagnostics: () =>
    api.get('/parser/packagers/diagnostics'),
};

// ================================
// ⭐ FIELD EDITOR APIs (NUEVO)
// ================================

export const fieldsAPI = {
  /**
   * Obtener metadata de todos los campos
   */
  getAllMetadata: () =>
    api.get('/fields/metadata'),

  /**
   * Obtener metadata de un campo específico
   */
  getMetadata: (fieldNumber) =>
    api.get(`/fields/metadata/${fieldNumber}`),

  /**
   * Obtener campos requeridos para un tipo de transacción
   */
  getRequired: (processingCode) =>
    api.get('/fields/required', { params: { processingCode } }),

  /**
   * Validar un campo
   */
  validate: (fieldNumber, value) =>
    api.post('/fields/validate', { fieldNumber, value }),

  /**
   * Generar campos comunes (STAN, RRN, timestamps)
   */
  generateCommon: () =>
    api.post('/fields/generate/common'),

  /**
   * Generar campos específicos
   */
  generate: (fieldsToGenerate, mode = 'SEQUENTIAL') =>
    api.post('/fields/generate', { fieldsToGenerate, generationMode: mode }),

  /**
   * Auto-completar campos faltantes
   */
  autocomplete: () =>
    api.post('/fields/autocomplete'),

  /**
   * Resetear secuencia de STAN
   */
  resetStan: () =>
    api.post('/fields/generate/stan/reset'),
};

// ================================
// ⭐ TEMPLATES APIs (NUEVO)
// ================================

export const templatesAPI = {
  /**
   * Listar todos los templates
   */
  getAll: () =>
    api.get('/templates'),

  /**
   * Obtener template por ID
   */
  getById: (templateId) =>
    api.get(`/templates/${templateId}`),

  /**
   * Obtener templates por categoría
   */
  getByCategory: (category) =>
    api.get(`/templates/category/${category}`),

  /**
   * Obtener templates por tipo de transacción
   */
  getByType: (transactionType) =>
    api.get(`/templates/type/${transactionType}`),

  /**
   * Crear nuevo template
   * @param {Object} template - Template completo con estructura:
   * {
   *   id, name, description, transactionType, category,
   *   fields: { "0": { fieldNumber, value }, "2": { ... } }
   * }
   */
  create: (template) =>
    api.post('/templates', template),

  /**
   * Actualizar template existente
   */
  update: (templateId, template) =>
    api.put(`/templates/${templateId}`, template),

  /**
   * Eliminar template
   */
  delete: (templateId) =>
    api.delete(`/templates/${templateId}`),

  /**
   * Aplicar template (genera campos)
   * @param {Object} userInputs - Campos a sobrescribir: { "2": "nuevo-pan", ... }
   */
  apply: (templateId, userInputs = {}) =>
    api.post(`/templates/${templateId}/apply`, { userInputs }),

  /**
   * Clonar template
   */
  clone: (templateId, newName) =>
    api.post(`/templates/${templateId}/clone`, { newName }),

  /**
   * Exportar template a JSON
   */
  export: (templateId) =>
    api.get(`/templates/${templateId}/export`),

  /**
   * Importar template desde JSON
   */
  import: (json) =>
    api.post('/templates/import', { json }),

  /**
   * Obtener estadísticas de templates
   */
  stats: () =>
    api.get('/templates/stats'),
};

// ================================
// ⭐ PACKAGER TEST APIs (NUEVO)
// ================================

export const packagerAPI = {
  /**
   * Listar packagers disponibles
   */
  available: () =>
    api.get('/packager/available'),

  /**
   * Decodificar con packager específico
   */
  decode: (rawMessage, packager, format = 'hex') =>
    api.post('/packager/decode', { rawMessage, packager, format }),

  /**
   * Validar packager
   */
  validate: (packagerName, requiredFields) =>
    api.post('/packager/validate', requiredFields, { params: { packagerName } }),

  /**
   * Info de campo específico
   */
  fieldInfo: (packagerName, fieldNumber) =>
    api.get(`/packager/${packagerName}/field/${fieldNumber}`),

  /**
   * Quick test de packager
   */
  test: (packagerName) =>
    api.get(`/packager/test/${packagerName}`),
};

// ================================
// HELPER FUNCTIONS (EXISTENTES)
// ================================

export const handleAPIError = (error) => {
  if (error.response) {
    // El servidor respondió con un código de estado fuera del rango 2xx
    return {
      success: false,
      message: error.response.data?.message || 'Error del servidor',
      errorCode: error.response.status,
      data: error.response.data,
    };
  } else if (error.request) {
    // La petición se hizo pero no hubo respuesta
    return {
      success: false,
      message: 'No hay respuesta del servidor. Verifica que el backend esté corriendo en localhost:8081',
      errorCode: 'NO_RESPONSE',
    };
  } else {
    // Algo sucedió al configurar la petición
    return {
      success: false,
      message: error.message || 'Error desconocido',
      errorCode: 'UNKNOWN',
    };
  }
};

export default api;