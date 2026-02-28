export default function EntryModeSelector({ value, onChange, disabled }) {
  const entryModes = [
    { code: '051', label: 'Chip/EMV', posCode: '00', requiresTrack2: true, requiresPin: true },
    { code: '021', label: 'Banda Magnética', posCode: '00', requiresTrack2: true, requiresPin: false },
    { code: '070', label: 'Contactless unknow', posCode: '00', requiresTrack2: false, requiresPin: false },
    { code: '072', label: 'Contactless not capability capture pin', posCode: '00', requiresTrack2: false, requiresPin: false },
    { code: '071', label: 'Contactless capability capture pin', posCode: '00', requiresTrack2: false, requiresPin: false },
    { code: '012', label: 'E-commerce', posCode: '59', requiresTrack2: false, requiresPin: false },
    { code: '011', label: 'Manual/Keyed', posCode: '08', requiresTrack2: false, requiresPin: false },
    { code: '010', label: 'Manual/Keyed (010)', posCode: '08', requiresTrack2: false, requiresPin: false }
  ];

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Entry Mode (Campo 22)
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
      >
        {entryModes.map(mode => (
          <option key={mode.code} value={mode.code}>
            {mode.code} - {mode.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// Hook para obtener POS Code automáticamente
export function usePosCodeForEntryMode(entryMode) {
  const modes = [
    { code: '051', posCode: '00' },
    { code: '021', posCode: '00' },
    { code: '072', posCode: '00' },
    { code: '071', posCode: '00' },
    { code: '070', posCode: '00' },
    { code: '012', posCode: '59' },
    { code: '011', posCode: '08' },
    { code: '010', posCode: '08' }
  ];

  const mode = modes.find(m => m.code === entryMode);
  return mode ? mode.posCode : '00';
}

// Hook para saber qué campos son requeridos
export function useFieldRequirements(entryMode) {
  const modes = [
    { code: '051', requiresTrack2: true },
    { code: '021', requiresTrack2: true },
    { code: '072', requiresTrack2: false },
    { code: '071', requiresTrack2: false },
    { code: '070', requiresTrack2: false },
    { code: '012', requiresTrack2: false },
    { code: '011', requiresTrack2: false },
    { code: '010', requiresTrack2: false }
  ];

  const mode = modes.find(m => m.code === entryMode);
  return {
    track2: mode ? mode.requiresTrack2 : false
  };
}