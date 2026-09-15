import React from 'react';
import { ApplianceRecord, FlueType, PassFailNA, YesNo, YesNoNA } from '../../types';
import { Plus, Trash2, Flame, ChevronDown, ChevronUp } from 'lucide-react';
import { ApplianceDropdownInput } from './ApplianceDropdownInput';
import {
  COMMON_APPLIANCE_TYPES,
  COMMON_LOCATIONS,
  COMMON_MAKES,
  MODELS_BY_MAKE,
  COMMON_MODELS_GENERAL,
} from '../../data/appliancePresets';

interface ApplianceSectionProps {
  appliances: ApplianceRecord[];
  setAppliances: React.Dispatch<React.SetStateAction<ApplianceRecord[]>>;
}

export const ApplianceSection: React.FC<ApplianceSectionProps> = ({
  appliances,
  setAppliances,
}) => {
  const [expandedIndex, setExpandedIndex] = React.useState<number>(0);

  const addAppliance = () => {
    if (appliances.length >= 5) {
      alert('The standard CP12 certificate template accommodates up to 5 appliances per sheet.');
      return;
    }

    const newApp: ApplianceRecord = {
      id: `app-${Date.now()}`,
      row_number: appliances.length + 1,
      location: '',
      make: '',
      model: '',
      type: 'Boiler',
      flue_type: 'RS',
      operating_pressure: '',
      safety_devices_correct: 'Yes',
      spillage_test: 'N/A',
      smoke_pellet_test: 'Pass',
      combustion_reading: '',
      satisfactory_termination: 'Yes',
      flue_condition: 'Pass',
      adequate_ventilation: 'Yes',
      landlord_appliance: 'Yes',
      inspected: 'Yes',
      appliance_serviced: 'Yes',
      appliance_safe: 'Yes',
    };

    setAppliances([...appliances, newApp]);
    setExpandedIndex(appliances.length);
  };

  const removeAppliance = (index: number) => {
    if (appliances.length <= 1) {
      alert('At least one appliance is required on a certificate.');
      return;
    }
    const updated = appliances
      .filter((_, idx) => idx !== index)
      .map((app, idx) => ({ ...app, row_number: idx + 1 }));
    setAppliances(updated);
    setExpandedIndex(Math.max(0, index - 1));
  };

  const updateAppliance = (index: number, updates: Partial<ApplianceRecord>) => {
    setAppliances((prev) =>
      prev.map((app, idx) => (idx === index ? { ...app, ...updates } : app))
    );
  };

  // Helper toggle for Yes / No / N/A buttons
  const renderSegmentedYesNoNA = (
    label: string,
    currentValue: YesNoNA,
    onChange: (v: YesNoNA) => void
  ) => (
    <div>
      <span className="block text-[11px] font-bold text-slate-700 mb-1 leading-tight uppercase tracking-wider">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
        {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`py-1.5 text-xs font-bold rounded-md transition ${
              currentValue === opt
                ? opt === 'Yes'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : opt === 'No'
                  ? 'bg-rose-700 text-white shadow-2xs'
                  : 'bg-slate-800 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );

  // Helper toggle for Pass / Fail / N/A
  const renderSegmentedPassFailNA = (
    label: string,
    currentValue: PassFailNA,
    onChange: (v: PassFailNA) => void
  ) => (
    <div>
      <span className="block text-[11px] font-bold text-slate-700 mb-1 leading-tight uppercase tracking-wider">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
        {(['Pass', 'Fail', 'N/A'] as PassFailNA[]).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`py-1.5 text-xs font-bold rounded-md transition ${
              currentValue === opt
                ? opt === 'Pass'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : opt === 'Fail'
                  ? 'bg-rose-700 text-white shadow-2xs'
                  : 'bg-slate-800 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );

  // Helper toggle for Yes / No
  const renderSegmentedYesNo = (
    label: string,
    currentValue: YesNo,
    onChange: (v: YesNo) => void,
    isSafeField = false
  ) => (
    <div>
      <span className="block text-[11px] font-bold text-slate-700 mb-1 leading-tight uppercase tracking-wider">
        {label}
      </span>
      <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
        {(['Yes', 'No'] as YesNo[]).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`py-1.5 text-xs font-bold rounded-md transition ${
              currentValue === opt
                ? opt === 'Yes'
                  ? isSafeField
                    ? 'bg-emerald-700 text-white shadow-2xs ring-2 ring-emerald-500/40'
                    : 'bg-emerald-700 text-white shadow-2xs'
                  : isSafeField
                  ? 'bg-rose-700 text-white shadow-2xs ring-2 ring-rose-500/40'
                  : 'bg-rose-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center">
            <Flame className="w-4 h-4 mr-1.5 text-amber-600" />
            Appliance Details &amp; Flue Tests ({appliances.length}/5)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            CP12 certificate accommodates up to 5 appliances on the fixed landscape page
          </p>
        </div>
        {appliances.length < 5 && (
          <button
            type="button"
            onClick={addAppliance}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-2xs transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Appliance</span>
          </button>
        )}
      </div>

      {/* Accordion / Cards for Appliances */}
      <div className="space-y-3">
        {appliances.map((app, index) => {
          const isExpanded = expandedIndex === index;
          return (
            <div
              key={app.id || index}
              className={`border rounded-xl transition overflow-hidden bg-white ${
                isExpanded
                  ? 'border-slate-400/80 shadow-sm ring-1 ring-slate-900/10'
                  : 'border-slate-200/90 shadow-2xs'
              }`}
            >
              {/* Header Bar */}
              <div
                onClick={() => setExpandedIndex(isExpanded ? -1 : index)}
                className={`p-3 cursor-pointer flex items-center justify-between select-none transition ${
                  isExpanded ? 'bg-slate-100/70 border-b border-slate-200' : 'bg-slate-50/70 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded-md bg-slate-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
                    {index + 1}
                  </span>
                  <div>
                    <span className="font-bold text-sm text-slate-900">
                      {app.location || 'Appliance ' + (index + 1)} — {app.type || 'Appliance'}
                    </span>
                    {(app.make || app.model) && (
                      <span className="text-xs text-slate-500 ml-2 font-mono">
                        ({[app.make, app.model].filter(Boolean).join(' ')})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span
                    className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-md border ${
                      app.appliance_safe === 'Yes'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {app.appliance_safe === 'Yes' ? '✓ SAFE' : '✕ NOT SAFE'}
                  </span>

                  {appliances.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeAppliance(index);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                      title="Remove appliance"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>

              {/* Form Body */}
              {isExpanded && (
                <div className="p-3.5 space-y-4">
                  {/* Row 1: Identification */}
                  {(() => {
                    const matchingModels = app.make && MODELS_BY_MAKE[app.make]
                      ? MODELS_BY_MAKE[app.make]
                      : COMMON_MODELS_GENERAL;
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <ApplianceDropdownInput
                          id={`app-loc-${index}`}
                          label="Location"
                          value={app.location}
                          onChange={(val) => updateAppliance(index, { location: val })}
                          options={COMMON_LOCATIONS}
                          placeholder="e.g. Kitchen, Utility"
                        />

                        <ApplianceDropdownInput
                          id={`app-type-${index}`}
                          label="Type"
                          value={app.type}
                          onChange={(val) => updateAppliance(index, { type: val })}
                          options={COMMON_APPLIANCE_TYPES}
                          placeholder="e.g. Boiler, Cooker"
                        />

                        <ApplianceDropdownInput
                          id={`app-make-${index}`}
                          label="Make"
                          value={app.make}
                          onChange={(val) => updateAppliance(index, { make: val })}
                          options={COMMON_MAKES}
                          placeholder="e.g. Worcester Bosch"
                        />

                        <ApplianceDropdownInput
                          id={`app-model-${index}`}
                          label="Model"
                          value={app.model}
                          onChange={(val) => updateAppliance(index, { model: val })}
                          options={matchingModels}
                          placeholder="e.g. Greenstar 30i"
                        />
                      </div>
                    );
                  })()}

                  {/* Row 2: Flue Type & Operating Pressure */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                        Flue Type (OF / RS / FL)
                      </label>
                      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 text-xs font-bold text-center">
                        {(['RS', 'OF', 'FL'] as FlueType[]).map((ft) => (
                          <button
                            key={ft}
                            type="button"
                            onClick={() => updateAppliance(index, { flue_type: ft })}
                            className={`py-1.5 rounded-md transition ${
                              app.flue_type === ft
                                ? 'bg-slate-900 text-white shadow-2xs'
                                : 'text-slate-600 hover:bg-slate-200/60'
                            }`}
                          >
                            {ft} ({ft === 'RS' ? 'Room Sealed' : ft === 'OF' ? 'Open' : 'Flueless'})
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`app-pressure-${index}`} className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                        Operating Pressure / Heat Input
                      </label>
                      <input
                        id={`app-pressure-${index}`}
                        type="text"
                        value={app.operating_pressure}
                        onChange={(e) => updateAppliance(index, { operating_pressure: e.target.value })}
                        placeholder="e.g. 20 mbar or 28 kW"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium"
                      />
                    </div>

                    {renderSegmentedYesNoNA(
                      'Safety device(s) correct operation',
                      app.safety_devices_correct,
                      (v) => updateAppliance(index, { safety_devices_correct: v })
                    )}
                  </div>

                  {/* Section: Flue Tests (3 fields) */}
                  <div className="bg-slate-50/90 p-3 rounded-xl border border-slate-200/90">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-800 block mb-2.5">
                      Flue Tests
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {renderSegmentedPassFailNA(
                        'Spillage test',
                        app.spillage_test,
                        (v) => updateAppliance(index, { spillage_test: v })
                      )}
                      {renderSegmentedPassFailNA(
                        'Smoke pellet flue flow',
                        app.smoke_pellet_test,
                        (v) => updateAppliance(index, { smoke_pellet_test: v })
                      )}
                      <div>
                        <label htmlFor={`app-combustion-init-${index}`} className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                          Initial Combustion Reading
                        </label>
                        <input
                          id={`app-combustion-init-${index}`}
                          type="text"
                          value={app.initial_combustion_reading ?? (app.combustion_reading || '')}
                          onChange={(e) => updateAppliance(index, { initial_combustion_reading: e.target.value })}
                          placeholder="e.g. 0.0004 or N/A"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white shadow-2xs hover:border-slate-400 font-medium"
                        />
                      </div>
                      <div>
                        <label htmlFor={`app-combustion-final-${index}`} className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                          Final Combustion Reading
                        </label>
                        <input
                          id={`app-combustion-final-${index}`}
                          type="text"
                          value={app.final_combustion_reading ?? (app.combustion_reading || '')}
                          onChange={(e) => updateAppliance(index, { final_combustion_reading: e.target.value })}
                          placeholder="e.g. 0.0003 or N/A"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 bg-white shadow-2xs hover:border-slate-400 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section: Inspection Details (7 fields) */}
                  <div className="bg-slate-50/90 p-3 rounded-xl border border-slate-200/90">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-800 block mb-2.5">
                      Inspection Details
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {renderSegmentedYesNoNA(
                        'Satisfactory termination',
                        app.satisfactory_termination,
                        (v) => updateAppliance(index, { satisfactory_termination: v })
                      )}
                      {renderSegmentedPassFailNA(
                        'Flue visual condition',
                        app.flue_condition,
                        (v) => updateAppliance(index, { flue_condition: v })
                      )}
                      {renderSegmentedYesNo(
                        'Adequate ventilation',
                        app.adequate_ventilation,
                        (v) => updateAppliance(index, { adequate_ventilation: v })
                      )}
                      {renderSegmentedYesNoNA(
                        "Landlord's appliance",
                        app.landlord_appliance,
                        (v) => updateAppliance(index, { landlord_appliance: v })
                      )}
                      {renderSegmentedYesNo(
                        'Inspected',
                        app.inspected,
                        (v) => updateAppliance(index, { inspected: v })
                      )}
                      {renderSegmentedYesNo(
                        'Appliance Visual Check',
                        app.appliance_visual_check || 'Yes',
                        (v) => updateAppliance(index, { appliance_visual_check: v })
                      )}
                      {renderSegmentedYesNo(
                        'Appliance serviced',
                        app.appliance_serviced,
                        (v) => updateAppliance(index, { appliance_serviced: v })
                      )}
                      <div className="col-span-1">
                        {renderSegmentedYesNo(
                          'Appliance Safe to Use',
                          app.appliance_safe,
                          (v) => updateAppliance(index, { appliance_safe: v }),
                          true
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
