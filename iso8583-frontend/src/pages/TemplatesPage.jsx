import { useState, useEffect } from 'react';
import { templatesAPI, handleAPIError } from '../services/api';
import {
  Save,
  Edit2,
  Trash2,
  Copy,
  Search,
  Filter,
  FileText,
  Play,
  X,
  Plus,
  Eye,
  Download,
  Upload
} from 'lucide-react';

export default function TemplatesPage() {
  // Estados principales
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Búsqueda y filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  // Modales
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Template seleccionado
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  // Formulario de template
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    description: '',
    transactionType: 'CUSTOM',
    category: 'CUSTOM',
    processingCode: '',
    fields: {}
  });

  // Estadísticas
  const [stats, setStats] = useState(null);

  // Cargar templates al montar
  useEffect(() => {
    loadTemplates();
    loadStats();
  }, []);

  /**
   * Cargar todos los templates
   */
  const loadTemplates = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await templatesAPI.getAll();
      setTemplates(response.data || []);
    } catch (err) {
      const errorInfo = handleAPIError(err);
      setError(errorInfo.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cargar estadísticas
   */
  const loadStats = async () => {
    try {
      const response = await templatesAPI.stats();
      setStats(response.data);
    } catch (err) {
      console.error('Error cargando stats:', err);
    }
  };

  /**
   * Crear template
   */
  const handleCreate = async () => {
    if (!formData.name.trim()) {
      alert('Por favor ingresa un nombre para el template');
      return;
    }

    try {
      const templateData = {
        ...formData,
        id: formData.name.toLowerCase().replace(/\s+/g, '-'),
        predefined: false
      };

      await templatesAPI.create(templateData);
      alert('✅ Template creado exitosamente');
      setShowCreateModal(false);
      resetForm();
      loadTemplates();
      loadStats();
    } catch (err) {
      const errorInfo = handleAPIError(err);
      alert('❌ Error creando template: ' + errorInfo.message);
    }
  };

  /**
   * Actualizar template
   */
  const handleUpdate = async () => {
    if (!formData.name.trim()) {
      alert('Por favor ingresa un nombre para el template');
      return;
    }

    try {
      await templatesAPI.update(selectedTemplate.id, formData);
      alert('✅ Template actualizado exitosamente');
      setShowEditModal(false);
      setSelectedTemplate(null);
      resetForm();
      loadTemplates();
    } catch (err) {
      const errorInfo = handleAPIError(err);
      alert('❌ Error actualizando template: ' + errorInfo.message);
    }
  };

  /**
   * Eliminar template
   */
  const handleDelete = async () => {
    try {
      await templatesAPI.delete(selectedTemplate.id);
      alert('✅ Template eliminado exitosamente');
      setShowDeleteConfirm(false);
      setSelectedTemplate(null);
      loadTemplates();
      loadStats();
    } catch (err) {
      const errorInfo = handleAPIError(err);
      alert('❌ Error eliminando template: ' + errorInfo.message);
    }
  };

  /**
   * Clonar template
   */
  const handleClone = async (template) => {
    const newName = prompt('Nombre para el clon:', template.name + ' (Copia)');
    if (!newName) return;

    try {
      await templatesAPI.clone(template.id, newName);
      alert('✅ Template clonado exitosamente');
      loadTemplates();
      loadStats();
    } catch (err) {
      const errorInfo = handleAPIError(err);
      alert('❌ Error clonando template: ' + errorInfo.message);
    }
  };

  /**
   * Usar template (cargar en transacción)
   */
  const handleUseTemplate = async (template) => {
    try {
      const response = await templatesAPI.apply(template.id, {});

      // Guardar en localStorage para que TransactionPage lo use
      localStorage.setItem('loaded-template', JSON.stringify({
        ...response.data,
        templateName: template.name
      }));

      // ✅ Mapear transactionType a ruta
      const typeToRoute = {
        'PURCHASE': '/transactions',
        'CASH_ADVANCE': '/transactions',
        'BALANCE_INQUIRY': '/transactions',
        'TRANSFER': '/transactions',
        'AUTHORIZATION': '/transactions',
        'CUSTOM': '/transactions'
      };

      const route = typeToRoute[template.transactionType] || '/transactions';

      // ✅ Navegar automáticamente
      window.location.href = route;

    } catch (err) {
      const errorInfo = handleAPIError(err);
      alert('❌ Error aplicando template: ' + errorInfo.message);
    }
  };

  /**
   * Exportar template
   */
  const handleExport = async (template) => {
    try {
      const response = await templatesAPI.export(template.id);
      const json = JSON.stringify(response.data, null, 2);

      // Descargar como archivo
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${template.id}.json`;
      a.click();
      URL.revokeObjectURL(url);

      alert('✅ Template exportado exitosamente');
    } catch (err) {
      const errorInfo = handleAPIError(err);
      alert('❌ Error exportando template: ' + errorInfo.message);
    }
  };

  /**
   * Importar template
   */
  const handleImport = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const json = JSON.parse(text);

      await templatesAPI.import(json);
      alert('✅ Template importado exitosamente');
      loadTemplates();
      loadStats();
    } catch (err) {
      alert('❌ Error importando template: ' + (err.message || 'Archivo inválido'));
    }
  };

  /**
   * Abrir modal de edición
   */
  const openEditModal = (template) => {
    setSelectedTemplate(template);
    setFormData({
      id: template.id,
      name: template.name,
      description: template.description || '',
      transactionType: template.transactionType || 'CUSTOM',
      category: template.category || 'CUSTOM',
      processingCode: template.processingCode || '',
      fields: template.fields || {}
    });
    setShowEditModal(true);
  };

  /**
   * Abrir modal de vista
   */
  const openViewModal = (template) => {
    setSelectedTemplate(template);
    setShowViewModal(true);
  };

  /**
   * Resetear formulario
   */
  const resetForm = () => {
    setFormData({
      id: '',
      name: '',
      description: '',
      transactionType: 'CUSTOM',
      category: 'CUSTOM',
      processingCode: '',
      fields: {}
    });
  };

  /**
   * Filtrar templates
   */
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || template.category === filterCategory;
    const matchesType = filterType === 'ALL' || template.transactionType === filterType;

    return matchesSearch && matchesCategory && matchesType;
  });

  // Categorías y tipos únicos
  const categories = ['ALL', ...new Set(templates.map(t => t.category).filter(Boolean))];
  const types = ['ALL', ...new Set(templates.map(t => t.transactionType).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              📚 Templates
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Gestiona plantillas de transacciones para pruebas rápidas
            </p>
          </div>
          <div className="flex gap-2">
            <label className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg cursor-pointer flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Importar
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Nuevo Template
            </button>
          </div>
        </div>
      </div>

      {/* Estadísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="Total Templates" value={stats.totalTemplates} icon="📚" />
          <StatCard title="Predefinidos" value={stats.predefinedCount} icon="🔒" />
          <StatCard title="Custom" value={stats.customCount} icon="✏️" />
          <StatCard title="Más Usado" value={stats.mostUsedTemplate?.name || '-'} icon="⭐" />
        </div>
      )}

      {/* Búsqueda y Filtros */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Búsqueda */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar templates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Filtro por Categoría */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'Todas las categorías' : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Tipo */}
          <div className="relative">
            <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {types.map(type => (
                <option key={type} value={type}>
                  {type === 'ALL' ? 'Todos los tipos' : type}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-red-800 dark:text-red-200">❌ {error}</p>
        </div>
      )}

      {/* Lista de Templates */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Cargando templates...</p>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No hay templates
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {searchTerm || filterCategory !== 'ALL' || filterType !== 'ALL'
              ? 'No se encontraron templates con los filtros aplicados'
              : 'Crea tu primer template para comenzar'}
          </p>
          {!searchTerm && filterCategory === 'ALL' && filterType === 'ALL' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
            >
              Crear Template
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTemplates.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onUse={() => handleUseTemplate(template)}
              onView={() => openViewModal(template)}
              onEdit={() => openEditModal(template)}
              onDelete={() => {
                setSelectedTemplate(template);
                setShowDeleteConfirm(true);
              }}
              onClone={() => handleClone(template)}
              onExport={() => handleExport(template)}
            />
          ))}
        </div>
      )}

      {/* Modal Crear Template */}
      {showCreateModal && (
        <TemplateFormModal
          title="Crear Nuevo Template"
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreate}
          onCancel={() => {
            setShowCreateModal(false);
            resetForm();
          }}
        />
      )}

      {/* Modal Editar Template */}
      {showEditModal && (
        <TemplateFormModal
          title="Editar Template"
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleUpdate}
          onCancel={() => {
            setShowEditModal(false);
            setSelectedTemplate(null);
            resetForm();
          }}
          isEdit
        />
      )}

      {/* Modal Ver Template */}
      {showViewModal && selectedTemplate && (
        <TemplateViewModal
          template={selectedTemplate}
          onClose={() => {
            setShowViewModal(false);
            setSelectedTemplate(null);
          }}
        />
      )}

      {/* Modal Confirmar Eliminación */}
      {showDeleteConfirm && selectedTemplate && (
        <DeleteConfirmModal
          template={selectedTemplate}
          onConfirm={handleDelete}
          onCancel={() => {
            setShowDeleteConfirm(false);
            setSelectedTemplate(null);
          }}
        />
      )}
    </div>
  );
}

/**
 * Card de estadística
 */
function StatCard({ title, value, icon }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
    </div>
  );
}

/**
 * Card de template
 */
function TemplateCard({ template, onUse, onView, onEdit, onDelete, onClone, onExport }) {
  const fieldCount = Object.keys(template.fields || {}).length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition-shadow p-4">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {template.name}
            </h3>
            {template.predefined && (
              <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded">
                Predefinido
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
            {template.description || 'Sin descripción'}
          </p>
        </div>
      </div>

      {/* Info */}
      <div className="flex gap-2 mb-3 text-xs">
        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded">
          {template.category}
        </span>
        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded">
          {template.transactionType}
        </span>
        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded">
          {fieldCount} campos
        </span>
      </div>

      {/* Botones */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onUse}
          className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md flex items-center justify-center gap-1 text-sm"
        >
          <Play className="w-4 h-4" />
          Usar
        </button>
        <button
          onClick={onView}
          className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md"
          title="Ver detalles"
        >
          <Eye className="w-4 h-4" />
        </button>
        <button
          onClick={onEdit}
          className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-md"
          title="Editar"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={onClone}
          className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md"
          title="Clonar"
        >
          <Copy className="w-4 h-4" />
        </button>
        <button
          onClick={onExport}
          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md"
          title="Exportar"
        >
          <Download className="w-4 h-4" />
        </button>
        {!template.predefined && (
          <button
            onClick={onDelete}
            className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md"
            title="Eliminar"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Modal de formulario (Crear/Editar)
 */
function TemplateFormModal({ title, formData, setFormData, onSubmit, onCancel, isEdit = false }) {
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nombre del Template *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Ej: Purchase Success"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Descripción
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Descripción del template..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tipo de Transacción
              </label>
              <select
                value={formData.transactionType}
                onChange={(e) => handleChange('transactionType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="CUSTOM">Custom</option>
                <option value="PURCHASE">Purchase</option>
                <option value="CASH_ADVANCE">Cash Advance</option>
                <option value="BALANCE_INQUIRY">Balance Inquiry</option>
                <option value="TRANSFER">Transfer</option>
                <option value="AUTHORIZATION">Authorization</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Categoría
              </label>
              <select
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="CUSTOM">Custom</option>
                <option value="POSITIVE">Positive</option>
                <option value="NEGATIVE">Negative</option>
                <option value="EDGE_CASE">Edge Case</option>
                <option value="REGRESSION">Regression</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Processing Code
            </label>
            <input
              type="text"
              value={formData.processingCode}
              onChange={(e) => handleChange('processingCode', e.target.value)}
              placeholder="000000"
              maxLength={6}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Campos (JSON)
            </label>
            <textarea
              value={JSON.stringify(formData.fields, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  handleChange('fields', parsed);
                } catch (err) {
                  // Inválido, no actualizar
                }
              }}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
              placeholder='{"2": {"fieldNumber": 2, "value": "4000000000000002"}}'
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Formato: {`{"fieldNumber": {"fieldNumber": X, "value": "..."}}`}
            </p>
          </div>
        </div>

        <div className="mt-6 flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Cancelar
          </button>
          <button
            onClick={onSubmit}
            disabled={!formData.name.trim()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {isEdit ? 'Actualizar' : 'Crear'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal de vista de template
 */
function TemplateViewModal({ template, onClose }) {
  const fields = Object.entries(template.fields || {}).sort(([a], [b]) => parseInt(a) - parseInt(b));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {template.name}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Metadata */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">ID</p>
              <p className="font-mono text-sm text-gray-900 dark:text-white">{template.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Processing Code</p>
              <p className="font-mono text-sm text-gray-900 dark:text-white">{template.processingCode}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Tipo</p>
              <p className="text-sm text-gray-900 dark:text-white">{template.transactionType}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Categoría</p>
              <p className="text-sm text-gray-900 dark:text-white">{template.category}</p>
            </div>
          </div>

          {/* Descripción */}
          {template.description && (
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-gray-700 dark:text-gray-300">{template.description}</p>
            </div>
          )}

          {/* Campos */}
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
              Campos ({fields.length})
            </h4>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                      Campo
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {fields.map(([fieldNumber, fieldData]) => (
                    <tr key={fieldNumber}>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-mono font-bold text-gray-900 dark:text-white">
                        {fieldNumber}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-900 dark:text-white break-all">
                        {fieldData.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal de confirmación de eliminación
 */
function DeleteConfirmModal({ template, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
              <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Eliminar Template
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              ¿Estás seguro de que deseas eliminar el template <strong>"{template.name}"</strong>?
              Esta acción no se puede deshacer.
            </p>
          </div>
        </div>

        <div className="mt-6 flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}