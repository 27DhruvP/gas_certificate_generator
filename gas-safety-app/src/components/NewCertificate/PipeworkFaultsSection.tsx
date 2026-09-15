import React from 'react';
import { PipeworkChecks, FaultRecord, YesNo, YesNoNA } from '../../types';
import { ShieldAlert, CheckCircle2, AlertTriangle, Plus, Trash2, Gauge, RefreshCw } from 'lucide-react';
import { calculateTightnessDrop } from '../../utils/tightnessUtils';

interface PipeworkFaultsSectionProps {
  pipework: PipeworkChecks;
  setPipework: React.Dispatch<React.SetStateAction<PipeworkChecks>>;
  faults: FaultRecord[];
  setFaults: React.Dispatch<React.SetStateAction<FaultRecord[]>>;
  startMbar?: string;
  setStartMbar?: (val: string) => void;
  finishMbar?: string;
  setFinishMbar?: (val: string) => void;
  onSyncTightnessNote?: (start: string, finish: string) => void;
}

export const PipeworkFaultsSection: React.FC<PipeworkFaultsSectionProps> = ({
  pipework,
  setPipework,
  faults,
  setFaults,
  startMbar = '',
  setStartMbar,
  finishMbar = '',
  setFinishMbar,
  onSyncTightnessNote,
}) => {
  const currentStart = pipework.start_mbar !== undefined ? pipework.start_mbar : (startMbar || '');
  const currentFinish = pipework.finish_mbar !== undefined ? pipework.finish_mbar : (finishMbar || '');

  const tightnessResult = calculateTightnessDrop(currentStart, currentFinish);

  const handleStartChange = (val: string) => {
    if (setStartMbar) setStartMbar(val);
    setPipework((prev) => ({ ...prev, start_mbar: val }));
    if (onSyncTightnessNote) {
      onSyncTightnessNote(val, currentFinish);
    }
  };

  const handleFinishChange = (val: string) => {
    if (setFinishMbar) setFinishMbar(val);
    setPipework((prev) => ({ ...prev, finish_mbar: val }));
    if (onSyncTightnessNote) {
      onSyncTightnessNote(currentStart, val);
    }
  };

  const updatePipework = (field: keyof PipeworkChecks, val: YesNo) => {
    setPipework((prev) => ({ ...prev, [field]: val }));
  };

  const addFaultRow = () => {
    if (faults.length >= 5) return;
    const newFault: FaultRecord = {
      id: `fault-${Date.now()}`,
      row_number: faults.length + 1,
      fault_details: '',
      rectification_work: '',
      warning_notice_issued: 'N/A',
      warning_tag_fixed: 'N/A',
    };
    setFaults([...faults, newFault]);
  };

  const removeFaultRow = (idx: number) => {
    const updated = faults
      .filter((_, i) => i !== idx)
      .map((f, i) => ({ ...f, row_number: i + 1 }));
    setFaults(updated);
  };

  const updateFault = (idx: number, updates: Partial<FaultRecord>) => {
    setFaults((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...updates } : f))
    );
  };

  const renderPipeworkToggle = (label: string, field: keyof PipeworkChecks) => {
    const current = pipework[field];
    return (
      <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 flex flex-col justify-between shadow-2xs">
        <span className="text-xs font-bold text-slate-800 mb-2.5 leading-snug">
          {label}
        </span>
        <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-lg border border-slate-300/60">
          {(['Yes', 'No'] as YesNo[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => updatePipework(field, opt)}
              className={`py-1.5 text-xs font-bold rounded-md transition ${
                current === opt
                  ? opt === 'Yes'
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'bg-rose-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/60'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Pipework Checks */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
            Gas Installation Pipework Checks
          </h3>
          <span className="text-xs text-slate-500 font-mono">Visual &amp; Tightness</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {renderPipeworkToggle('Satisfactory Visual Inspection', 'visual_inspection_satisfactory')}
          {renderPipeworkToggle('Emergency Control Accessible', 'emergency_control_accessible')}
          {renderPipeworkToggle('Satisfactory Gas Tightness Test', 'gas_tightness_satisfactory')}
          {renderPipeworkToggle('Equipotential Bonding Satisfactory', 'bonding_satisfactory')}
        </div>

        {/* Tightness Test Pressure Readings (Varying Start & Finish mbar) */}
        <div id="tightness-test-readings-card" className="mt-3 bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2.5 pb-2 border-b border-slate-200/80">
            <div className="flex items-center space-x-2">
              <Gauge className="w-4 h-4 text-slate-700 flex-shrink-0" />
              <div>
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Tightness Test Pressure Readings (mbar)
                </span>
                <p className="text-[11px] text-slate-500">
                  Recorded during installation pipework test (IGEM/UP/1B) &amp; automatically logged into Certificate Notes
                </p>
              </div>
            </div>
            {/* Calculated Drop Badge */}
            <div className="flex items-center">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-mono font-bold uppercase ${
                tightnessResult.drop === 0
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : tightnessResult.isSatisfactory
                  ? 'bg-blue-100 text-blue-900 border border-blue-300'
                  : 'bg-rose-100 text-rose-900 border border-rose-300'
              }`}>
                Drop: {tightnessResult.drop !== null ? `${tightnessResult.drop.toFixed(2)} mbar` : '--'} ({tightnessResult.statusText})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2.5">
            <div>
              <label htmlFor="start-mbar-input" className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Start Test Pressure (mbar)
              </label>
              <div className="relative">
                <input
                  id="start-mbar-input"
                  type="text"
                  value={currentStart}
                  onChange={(e) => handleStartChange(e.target.value)}
                  placeholder="e.g. 20.0"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono font-bold text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
                />
                <span className="absolute right-3 top-2 text-xs font-mono text-slate-400 font-medium">mbar</span>
              </div>
            </div>

            <div>
              <label htmlFor="finish-mbar-input" className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Finish Test Pressure (mbar)
              </label>
              <div className="relative">
                <input
                  id="finish-mbar-input"
                  type="text"
                  value={currentFinish}
                  onChange={(e) => handleFinishChange(e.target.value)}
                  placeholder="e.g. 20.0"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono font-bold text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
                />
                <span className="absolute right-3 top-2 text-xs font-mono text-slate-400 font-medium">mbar</span>
              </div>
            </div>
          </div>
        </div>

        {/* Warning Notice & Tag Toggles */}
        <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-3 flex flex-col justify-between shadow-2xs">
            <span className="text-xs font-bold text-amber-950 mb-1 leading-snug">
              Warning Notice Issued?
            </span>
            <span className="text-[10px] text-amber-800 mb-2">
              Refers to separate Warning Notice / Danger Do Not Use pad
            </span>
            <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-lg border border-amber-300">
              {(['Yes', 'No'] as YesNo[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => updatePipework('warning_notice_issued', opt)}
                  className={`py-1.5 text-xs font-bold rounded-md transition ${
                    (pipework.warning_notice_issued || 'No') === opt
                      ? opt === 'Yes'
                        ? 'bg-rose-700 text-white'
                        : 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-3 flex flex-col justify-between shadow-2xs">
            <span className="text-xs font-bold text-amber-950 mb-1 leading-snug">
              Warning Tag or Label Fixed?
            </span>
            <span className="text-[10px] text-amber-800 mb-2">
              Safety warning tag fixed to unsafe gas appliance or pipework
            </span>
            <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-lg border border-amber-300">
              {(['Yes', 'No'] as YesNo[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => updatePipework('warning_tag_fixed', opt)}
                  className={`py-1.5 text-xs font-bold rounded-md transition ${
                    (pipework.warning_tag_fixed || 'No') === opt
                      ? opt === 'Yes'
                        ? 'bg-rose-700 text-white'
                        : 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Faults and Rectification */}
      <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center">
              <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-600" />
              Faults &amp; Rectification Work (Optional)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Record defects, warning notices, or rectification actions taken on appliances
            </p>
          </div>
          {faults.length < 5 && (
            <button
              type="button"
              onClick={addFaultRow}
              className="inline-flex items-center space-x-1 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 shadow-2xs transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 text-amber-600" />
              <span>Record Fault</span>
            </button>
          )}
        </div>

        {faults.length === 0 ? (
          <div className="text-center py-4 bg-white rounded-lg border border-dashed border-slate-200 text-xs text-slate-500 font-medium">
            No faults or defects recorded. All gas appliances tested operational and compliant.
          </div>
        ) : (
          <div className="space-y-3">
            {faults.map((f, idx) => (
              <div key={f.id || idx} className="p-3 bg-white border border-amber-300/80 rounded-xl space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-amber-900 uppercase tracking-wide">
                    Fault Record #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFaultRow(idx)}
                    className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center transition"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor={`fault-details-${idx}`} className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                      Details of Fault
                    </label>
                    <input
                      id={`fault-details-${idx}`}
                      type="text"
                      value={f.fault_details}
                      onChange={(e) => updateFault(idx, { fault_details: e.target.value })}
                      placeholder="e.g. Cooker flame failure device inoperative"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium"
                    />
                  </div>

                  <div>
                    <label htmlFor={`fault-rectification-${idx}`} className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                      Rectification Work Carried Out
                    </label>
                    <input
                      id={`fault-rectification-${idx}`}
                      type="text"
                      value={f.rectification_work}
                      onChange={(e) => updateFault(idx, { rectification_work: e.target.value })}
                      placeholder="e.g. Appliance capped off with owner consent"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                      Warning Notice Issued?
                    </span>
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs text-center font-bold">
                      {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateFault(idx, { warning_notice_issued: opt })}
                          className={`py-1 rounded-md transition ${
                            f.warning_notice_issued === opt
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-bold text-slate-700 mb-1 uppercase tracking-wider">
                      Warning Tag Fixed?
                    </span>
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs text-center font-bold">
                      {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateFault(idx, { warning_tag_fixed: opt })}
                          className={`py-1 rounded-md transition ${
                            f.warning_tag_fixed === opt
                              ? 'bg-slate-900 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
