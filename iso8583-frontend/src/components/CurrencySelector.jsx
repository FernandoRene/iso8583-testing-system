import { DollarSign, Calculator } from 'lucide-react';
import { useState, useEffect } from 'react';

// Tasas de cambio fijas para cálculos (editables por usuario)
const EXCHANGE_RATES = {
  '152': 0.00128,  // CLP a USD
  '604': 0.27,     // PEN a USD
  '032': 0.0011,   // ARS a USD
  '986': 0.19,     // BRL a USD
  '484': 0.058,    // MXN a USD
  '858': 0.026,    // UYU a USD
  '170': 0.00025,  // COP a USD
  '840': 1.0,      // USD a USD
  '068': 0.145     // BOB a USD
};

// Monedas comunes sugeridas
const SUGGESTED_CURRENCIES = [
  { code: '068', name: 'BOB', label: 'Boliviano (Bolivia)' },
  { code: '840', name: 'USD', label: 'Dólar (USA)' },
  { code: '152', name: 'CLP', label: 'Peso Chileno' },
  { code: '604', name: 'PEN', label: 'Sol (Perú)' },
  { code: '032', name: 'ARS', label: 'Peso Argentino' },
  { code: '986', name: 'BRL', label: 'Real (Brasil)' },
  { code: '484', name: 'MXN', label: 'Peso Mexicano' },
  { code: '858', name: 'UYU', label: 'Peso Uruguayo' },
  { code: '170', name: 'COP', label: 'Peso Colombiano' }
];

export default function CurrencySelector({
  transactionCurrency,
  onTransactionCurrencyChange,
  acquiringCountry,
  onAcquiringCountryChange,
  amount,
  settlementAmount,
  onSettlementAmountChange,
  settlementCurrency,
  onSettlementCurrencyChange,
  disabled = false
}) {
  const [includeSettlement, setIncludeSettlement] = useState(false);
  const [autoCalculated, setAutoCalculated] = useState(false);

  // Auto-habilitar settlement si moneda es extranjera
  useEffect(() => {
    const isInternational = transactionCurrency !== '068' && transactionCurrency !== '840';
    setIncludeSettlement(isInternational);

    // Auto-calcular settlement si es internacional y hay monto
    if (isInternational && amount && !autoCalculated) {
      calculateSettlement();
    }
  }, [transactionCurrency, amount]);

  const calculateSettlement = () => {
    if (!amount || !transactionCurrency) return;

    const rate = EXCHANGE_RATES[transactionCurrency];
    if (!rate) {
      console.warn(`No hay tasa de cambio para moneda ${transactionCurrency}`);
      return;
    }

    // Convertir amount a número (puede venir como "50.00" o 5000 cents)
    const numericAmount = parseFloat(amount);
    const settlementAmountCalc = (numericAmount * rate).toFixed(2);

    onSettlementAmountChange(settlementAmountCalc);
    onSettlementCurrencyChange('840'); // USD por defecto
    setAutoCalculated(true);
  };

  const handleTransactionCurrencyChange = (e) => {
    const value = e.target.value;
    // Validar 3 dígitos numéricos
    if (value === '' || /^\d{0,3}$/.test(value)) {
      onTransactionCurrencyChange(value);
      setAutoCalculated(false);
    }
  };

  const handleAcquiringCountryChange = (e) => {
    const value = e.target.value;
    // Validar 3 dígitos numéricos
    if (value === '' || /^\d{0,3}$/.test(value)) {
      onAcquiringCountryChange(value);
    }
  };

  const handleSettlementCurrencyChange = (e) => {
    const value = e.target.value;
    if (value === '' || /^\d{0,3}$/.test(value)) {
      onSettlementCurrencyChange(value);
    }
  };

  return (
    <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
        <DollarSign className="w-4 h-4" />
        <span>Información de Moneda</span>
      </div>

      {/* Transaction Currency - Campo 49 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Moneda de Transacción (Campo 49) *
        </label>
        <input
          type="text"
          value={transactionCurrency}
          onChange={handleTransactionCurrencyChange}
          list="currency-suggestions"
          maxLength="3"
          pattern="\d{3}"
          required
          disabled={disabled}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
          placeholder="068"
        />
        <datalist id="currency-suggestions">
          {SUGGESTED_CURRENCIES.map(curr => (
            <option key={curr.code} value={curr.code}>
              {curr.name} - {curr.label}
            </option>
          ))}
        </datalist>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Código ISO 4217 (3 dígitos). Default: 068 (BOB)
        </p>
      </div>

      {/* Acquiring Country - Campo 19 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          País Adquirente (Campo 19) *
        </label>
        <input
          type="text"
          value={acquiringCountry}
          onChange={handleAcquiringCountryChange}
          maxLength="3"
          pattern="\d{3}"
          required
          disabled={disabled}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
          placeholder="068"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Código ISO 3166 (3 dígitos). Default: 068 (Bolivia)
        </p>
      </div>

      {/* Settlement Section - Solo si moneda es internacional */}
      {includeSettlement && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <div className="flex items-start gap-2 mb-3">
            <Calculator className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-yellow-900 dark:text-yellow-100">
                Información de Liquidación (Settlement)
              </h4>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                {autoCalculated
                  ? `Auto-calculado usando tasa ${EXCHANGE_RATES[transactionCurrency] || 'N/A'} (editable)`
                  : 'Ingresa manualmente los datos de settlement'}
              </p>
            </div>
          </div>

          {/* Settlement Amount - Campo 6 */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Monto de Liquidación (Campo 6)
            </label>
            <input
              type="number"
              value={settlementAmount}
              onChange={(e) => {
                onSettlementAmountChange(e.target.value);
                setAutoCalculated(false);
              }}
              step="0.01"
              min="0"
              disabled={disabled}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                       focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
              placeholder="0.00"
            />
          </div>

          {/* Settlement Currency - Campo 51 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Moneda de Liquidación (Campo 51)
            </label>
            <input
              type="text"
              value={settlementCurrency}
              onChange={handleSettlementCurrencyChange}
              list="currency-suggestions"
              maxLength="3"
              pattern="\d{3}"
              disabled={disabled}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                       focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
              placeholder="840"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Default: 840 (USD)
            </p>
          </div>

          {autoCalculated && (
            <button
              type="button"
              onClick={calculateSettlement}
              disabled={disabled}
              className="mt-3 text-xs bg-yellow-200 dark:bg-yellow-800 hover:bg-yellow-300 dark:hover:bg-yellow-700
                       text-yellow-900 dark:text-yellow-100 px-3 py-1 rounded transition-colors"
            >
              🔄 Recalcular Settlement
            </button>
          )}
        </div>
      )}
    </div>
  );
}