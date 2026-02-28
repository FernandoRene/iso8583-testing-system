import { useState, useEffect } from 'react';
import { simulatorAPI, connectionAPI, templatesAPI, handleAPIError } from '../services/api';
import {
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Database,
  Wifi,
  WifiOff,
  FileText,
  AlertTriangle,
  RefreshCw,
  BarChart3
} from 'lucide-react';
import { PieChart, Pie, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [history, setHistory] = useState([]);
  const [systemStatus, setSystemStatus] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [templatesStats, setTemplatesStats] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // Cargar datos al montar
  useEffect(() => {
    loadAllData();
    // Auto-refresh cada 30 segundos
    const interval = setInterval(() => loadAllData(true), 30000);
    return () => clearInterval(interval);
  }, []);

  /**
   * Cargar todos los datos del dashboard
   */
  const loadAllData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      // 1. Cargar historial desde localStorage
      const savedHistory = localStorage.getItem('transaction-history');
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }

      // 2. Cargar estado del sistema
      try {
        const sysResponse = await simulatorAPI.getStatus();
        setSystemStatus(sysResponse.data);
      } catch (err) {
        console.error('Error cargando system status:', err);
      }

      // 3. Cargar estado de conexión
      try {
        const connResponse = await connectionAPI.getStatus();
        setConnectionStatus(connResponse.data);
      } catch (err) {
        console.error('Error cargando connection status:', err);
      }

      // 4. Cargar stats de templates
      try {
        const templatesResponse = await templatesAPI.stats();
        setTemplatesStats(templatesResponse.data);
      } catch (err) {
        console.error('Error cargando templates stats:', err);
      }

      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error cargando dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  /**
   * Calcular métricas del historial
   */
  const calculateMetrics = () => {
    const total = history.length;
    const approved = history.filter(t => t.responseCode === '00' || t.responseCode === '000').length;
    const rejected = history.filter(t => {
      const status = getTransactionStatus(t);
      return status === 'rejected';
    }).length;
    const errors = history.filter(t => {
      const status = getTransactionStatus(t);
      return status === 'error';
    }).length;
    const successRate = total > 0 ? ((approved / total) * 100).toFixed(1) : 0;
    const avgResponseTime = total > 0
      ? (history.reduce((sum, t) => sum + (t.responseTime || 0), 0) / total).toFixed(0)
      : 0;

    return { total, approved, rejected, errors, successRate, avgResponseTime };
  };

  /**
   * Determinar estado de transacción
   */
  const getTransactionStatus = (item) => {
    if (!item.responseCode || item.errorMessage) return 'error';
    if (item.responseCode === '00' || item.responseCode === '000') return 'approved';
    return 'rejected';
  };

  /**
   * Datos para gráfico de tipos de transacción
   */
  const getTypeDistribution = () => {
    const types = {};
    history.forEach(t => {
      const type = t.transactionType || 'UNKNOWN';
      types[type] = (types[type] || 0) + 1;
    });

    return Object.entries(types).map(([name, value]) => ({ name, value }));
  };

  /**
   * Datos para gráfico de éxito/rechazo por tipo
   */
  const getTypeSuccessRate = () => {
    const types = {};
    history.forEach(t => {
      const type = t.transactionType || 'UNKNOWN';
      const status = getTransactionStatus(t);

      if (!types[type]) {
        types[type] = { name: type, approved: 0, rejected: 0, errors: 0 };
      }

      if (status === 'approved') types[type].approved++;
      else if (status === 'rejected') types[type].rejected++;
      else types[type].errors++;
    });

    return Object.values(types);
  };

  /**
   * Top códigos de respuesta
   */
  const getTopResponseCodes = () => {
    const codes = {};
    history.forEach(t => {
      const code = t.responseCode || 'N/A';
      codes[code] = (codes[code] || 0) + 1;
    });

    return Object.entries(codes)
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  /**
   * Transacciones por hora (últimas 24h)
   */
  const getHourlyDistribution = () => {
    const now = new Date();
    const hours = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date(now.getTime() - (23 - i) * 60 * 60 * 1000).getHours();
      return { hour: `${hour}:00`, count: 0 };
    });

    history.forEach(t => {
      const txTime = new Date(t.timestamp);
      const hoursDiff = Math.floor((now - txTime) / (1000 * 60 * 60));
      if (hoursDiff < 24) {
        const hourIndex = 23 - hoursDiff;
        if (hours[hourIndex]) hours[hourIndex].count++;
      }
    });

    return hours;
  };

  const metrics = calculateMetrics();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Última actualización: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={() => loadAllData(true)}
          disabled={refreshing}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Cards de Métricas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Transacciones"
          value={metrics.total}
          icon={Activity}
          color="blue"
        />
        <MetricCard
          title="Aprobadas"
          value={metrics.approved}
          icon={CheckCircle}
          color="green"
          subtitle={`${metrics.successRate}% éxito`}
        />
        <MetricCard
          title="Rechazadas"
          value={metrics.rejected}
          icon={XCircle}
          color="yellow"
        />
        <MetricCard
          title="Errores"
          value={metrics.errors}
          icon={AlertTriangle}
          color="red"
        />
      </div>

      {/* Estado del Sistema */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SystemStatusCard
          title="Modo del Sistema"
          status={systemStatus}
          icon={Database}
        />
        <ConnectionStatusCard
          title="Conexión"
          status={connectionStatus}
          icon={Wifi}
        />
        <TemplatesStatusCard
          title="Templates"
          stats={templatesStats}
          icon={FileText}
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribución por Tipo */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Distribución por Tipo
          </h3>
          {getTypeDistribution().length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={getTypeDistribution()}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {getTypeDistribution().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="No hay transacciones aún" />
          )}
        </div>

        {/* Éxito/Rechazo por Tipo */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Éxito vs Rechazo por Tipo
          </h3>
          {getTypeSuccessRate().length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getTypeSuccessRate()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="approved" fill="#10b981" name="Aprobadas" />
                <Bar dataKey="rejected" fill="#f59e0b" name="Rechazadas" />
                <Bar dataKey="errors" fill="#ef4444" name="Errores" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="No hay datos disponibles" />
          )}
        </div>
      </div>

      {/* Tendencia Temporal */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Transacciones por Hora (Últimas 24h)
        </h3>
        {history.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={getHourlyDistribution()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" name="Transacciones" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState message="No hay historial de transacciones" />
        )}
      </div>

      {/* Tablas de Resumen */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Códigos de Respuesta */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Top Códigos de Respuesta
          </h3>
          {getTopResponseCodes().length > 0 ? (
            <div className="space-y-3">
              {getTopResponseCodes().map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold text-gray-400 dark:text-gray-600">
                      #{index + 1}
                    </span>
                    <div>
                      <p className="font-mono font-semibold text-gray-900 dark:text-white">
                        {item.code}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {getResponseCodeDescription(item.code)}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-blue-600">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="No hay datos de códigos" />
          )}
        </div>

        {/* Métricas de Performance */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Métricas de Performance
          </h3>
          <div className="space-y-4">
            <PerformanceMetric
              label="Tiempo de Respuesta Promedio"
              value={`${metrics.avgResponseTime}ms`}
              icon={Clock}
            />
            <PerformanceMetric
              label="Tasa de Éxito"
              value={`${metrics.successRate}%`}
              icon={metrics.successRate >= 90 ? TrendingUp : TrendingDown}
              color={metrics.successRate >= 90 ? 'green' : 'yellow'}
            />
            <PerformanceMetric
              label="Transacciones en las Últimas 24h"
              value={history.filter(t => {
                const diff = new Date() - new Date(t.timestamp);
                return diff < 24 * 60 * 60 * 1000;
              }).length}
              icon={BarChart3}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Componente de Card de Métrica
 */
function MetricCard({ title, value, icon: Icon, color, subtitle }) {
  const colorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
    green: 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    yellow: 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
    red: 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            {title}
          </p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
            {value}
          </p>
          {subtitle && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {subtitle}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

/**
 * Card de Estado del Sistema
 */
function SystemStatusCard({ title, status, icon: Icon }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center gap-3 mb-4">
        <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>
      {status ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Modo:</span>
            <span className={`px-2 py-1 rounded text-xs font-semibold ${
              status.mode === 'real'
                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                : 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
            }`}>
              {status.mode?.toUpperCase() || 'N/A'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Mensajes:</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {status.stats?.totalMessagesSent || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Promedio:</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {status.stats?.averageResponseTime || 0}ms
            </span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">No disponible</p>
      )}
    </div>
  );
}

/**
 * Card de Estado de Conexión
 */
function ConnectionStatusCard({ title, status, icon: Icon }) {
  const isConnected = status?.connectionStatus?.connected;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center gap-3 mb-4">
        {isConnected ? (
          <Wifi className="w-5 h-5 text-green-600 dark:text-green-400" />
        ) : (
          <WifiOff className="w-5 h-5 text-red-600 dark:text-red-400" />
        )}
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>
      {status ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Estado:</span>
            <span className={`px-2 py-1 rounded text-xs font-semibold ${
              isConnected
                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
            }`}>
              {isConnected ? 'CONECTADO' : 'DESCONECTADO'}
            </span>
          </div>
          {status.connectionStatus?.host && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Host:</span>
              <span className="text-sm font-mono text-gray-900 dark:text-white">
                {status.connectionStatus.host}:{status.connectionStatus.port}
              </span>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">No disponible</p>
      )}
    </div>
  );
}

/**
 * Card de Estado de Templates
 */
function TemplatesStatusCard({ title, stats, icon: Icon }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center gap-3 mb-4">
        <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>
      {stats ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Total:</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {stats.totalTemplates || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Predefinidos:</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {stats.predefinedCount || 0}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600 dark:text-gray-400">Custom:</span>
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {stats.customCount || 0}
            </span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">No disponible</p>
      )}
    </div>
  );
}

/**
 * Métrica de Performance
 */
function PerformanceMetric({ label, value, icon: Icon, color = 'blue' }) {
  const colorClasses = {
    blue: 'text-blue-600 dark:text-blue-400',
    green: 'text-green-600 dark:text-green-400',
    yellow: 'text-yellow-600 dark:text-yellow-400',
  };

  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
      <div className="flex items-center gap-3">
        <Icon className={`w-5 h-5 ${colorClasses[color]}`} />
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {label}
        </span>
      </div>
      <span className="text-lg font-bold text-gray-900 dark:text-white">
        {value}
      </span>
    </div>
  );
}

/**
 * Estado vacío
 */
function EmptyState({ message }) {
  return (
    <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
      <div className="text-center">
        <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
        <p className="text-sm">{message}</p>
      </div>
    </div>
  );
}

/**
 * Descripción de códigos de respuesta
 */
function getResponseCodeDescription(code) {
  const descriptions = {
    '00': 'Aprobada',
    '000': 'Aprobada',
    '05': 'No honrar',
    '30': 'Error de formato',
    '51': 'Fondos insuficientes',
    '54': 'Tarjeta vencida',
    '55': 'PIN incorrecto',
    '91': 'Emisor no disponible',
    '96': 'Error del sistema',
  };
  return descriptions[code] || 'Código desconocido';
}