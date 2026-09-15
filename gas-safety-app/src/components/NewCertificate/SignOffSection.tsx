import React from 'react';
import { RecipientCapacity, SafetyAlarms, YesNoNA } from '../../types';
import { SignaturePad } from '../SignaturePad';
import { FileCheck, Calendar, UserCheck, ShieldCheck, AlertCircle, Clock, Gauge, Plus } from 'lucide-react';
import { getTodayDateString, calculateNextSafetyCheckDue, formatUKPadDate } from '../../utils/dateUtils';
import { formatTightnessNote } from '../../utils/tightnessUtils';

interface SignOffSectionProps {
  serialNo: string;
  setSerialNo: (val: string) => void;
  certificateDate: string;
  setCertificateDate: (val: string) => void;
  nextInspectionDate: string;
  setNextInspectionDate: (val: string) => void;

  engineerSignedName: string;
  setEngineerSignedName: (val: string) => void;
  engineerSignatureData?: string;
  setEngineerSignatureData: (val: string) => void;
  engineerSignDate: string;
  setEngineerSignDate: (val: string) => void;

  receivedByName: string;
  setReceivedByName: (val: string) => void;
  receivedBySignatureData?: string;
  setReceivedBySignatureData: (val: string) => void;
  receivedByCapacity: RecipientCapacity;
  setReceivedByCapacity: (val: RecipientCapacity) => void;
  receivedByDate: string;
  setReceivedByDate: (val: string) => void;
  unattendedVisit?: boolean;
  setUnattendedVisit?: (val: boolean) => void;

  alarms?: SafetyAlarms;
  setAlarms?: React.Dispatch<React.SetStateAction<SafetyAlarms>>;

  otherComments?: string;
  setOtherComments?: (val: string) => void;

  defaultEngineerSignature?: string;
  startMbar?: string;
  setStartMbar?: (val: string) => void;
  finishMbar?: string;
  setFinishMbar?: (val: string) => void;
}

export const SignOffSection: React.FC<SignOffSectionProps> = ({
  serialNo,
  setSerialNo,
  certificateDate,
  setCertificateDate,
  nextInspectionDate,
  setNextInspectionDate,
  engineerSignedName,
  setEngineerSignedName,
  engineerSignatureData,
  setEngineerSignatureData,
  engineerSignDate,
  setEngineerSignDate,
  receivedByName,
  setReceivedByName,
  receivedBySignatureData,
  setReceivedBySignatureData,
  receivedByCapacity,
  setReceivedByCapacity,
  receivedByDate,
  setReceivedByDate,
  unattendedVisit = false,
  setUnattendedVisit,
  alarms,
  setAlarms,
  otherComments = '',
  setOtherComments,
  defaultEngineerSignature,
  startMbar = '20.0',
  setStartMbar,
  finishMbar = '20.0',
  setFinishMbar,
}) => {
  // Update certificate date and automatically recalculate Next Check Due Before
  const handleCertDateChange = (newDate: string) => {
    setCertificateDate(newDate);
    setEngineerSignDate(newDate);
    setReceivedByDate(newDate);
    if (newDate) {
      // Standard UK pad: 1 year minus 1 day (e.g. 5/8/26 -> 4/8/27)
      const dueBefore = calculateNextSafetyCheckDue(newDate, 'minusOneDay');
      setNextInspectionDate(dueBefore);
    }
  };

  const setPresetNextDue = (mode: 'minusOneDay' | 'exactYear') => {
    if (!certificateDate) return;
    const due = calculateNextSafetyCheckDue(certificateDate, mode);
    setNextInspectionDate(due);
  };

  const updateAlarm = (key: keyof SafetyAlarms, val: YesNoNA) => {
    if (setAlarms) {
      setAlarms((prev) => ({
        ...prev,
        [key]: val,
      }));
    }
  };

  return (
    <div className="space-y-4">
      {/* Date & Serial No Meta */}
      <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-slate-700" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Certificate Inspection Date &amp; Serial No.
            </h4>
          </div>
          <span className="text-[11px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
            Next check due auto-calculated (12 months)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Certificate Serial No */}
          <div>
            <label htmlFor="cert-serial-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
              Report Ref / Serial No.
            </label>
            <div className="relative">
              <input
                id="cert-serial-input"
                type="text"
                value={serialNo}
                onChange={(e) => setSerialNo(e.target.value)}
                placeholder="e.g. 4223082"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono font-black text-red-600 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">Printed on official certificate pad</span>
          </div>

          {/* Inspection Date */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="cert-date-input" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Inspection Date
              </label>
              <button
                type="button"
                onClick={() => handleCertDateChange(getTodayDateString())}
                className="text-[10px] text-slate-700 hover:text-slate-900 font-bold underline cursor-pointer"
              >
                Set Today
              </button>
            </div>
            <input
              id="cert-date-input"
              type="date"
              value={certificateDate}
              onChange={(e) => handleCertDateChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-mono font-bold focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 cursor-pointer"
            />
            <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
              <span>Pad format: <strong className="text-slate-700 font-mono">{formatUKPadDate(certificateDate, 'short') || '—'}</strong></span>
              <span>Next due: <strong className="text-slate-700 font-mono">{formatUKPadDate(nextInspectionDate, 'short') || '—'}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Safety Alarms (CO & Smoke) Checklist */}
      {alarms && setAlarms && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center mb-3">
            <ShieldCheck className="w-4 h-4 mr-1.5 text-emerald-600" />
            Carbon Monoxide &amp; Smoke/Heat Alarm Checks
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Approved CO Alarms */}
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col justify-between">
              <span className="font-bold text-slate-800 mb-2 leading-tight">
                Audible CO Alarms Fitted &amp; Located Correctly
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded font-bold text-center text-xs">
                {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateAlarm('co_alarms_fitted', opt)}
                    className={`py-1 rounded ${
                      alarms.co_alarms_fitted === opt ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* CO Alarms In Date */}
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col justify-between">
              <span className="font-bold text-slate-800 mb-2 leading-tight">
                Are CO Alarms In Date
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded font-bold text-center text-xs">
                {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateAlarm('co_alarms_in_date', opt)}
                    className={`py-1 rounded ${
                      alarms.co_alarms_in_date === opt ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Testing CO Alarms */}
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col justify-between">
              <span className="font-bold text-slate-800 mb-2 leading-tight">
                Testing of CO Alarms Satisfactory
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded font-bold text-center text-xs">
                {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateAlarm('co_alarms_tested', opt)}
                    className={`py-1 rounded ${
                      alarms.co_alarms_tested === opt ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Smoke / Heat Alarms */}
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col justify-between">
              <span className="font-bold text-slate-800 mb-2 leading-tight">
                Smoke/Heat Alarms Fitted &amp; Located Correctly
              </span>
              <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded font-bold text-center text-xs">
                {(['Yes', 'No', 'N/A'] as YesNoNA[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateAlarm('smoke_heat_alarms_fitted', opt)}
                    className={`py-1 rounded ${
                      alarms.smoke_heat_alarms_fitted === opt ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Signatures Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Engineer Sign-off */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center">
              <FileCheck className="w-4 h-4 mr-1.5 text-amber-600" />
              Issued By (Gas Safe Engineer)
            </h4>
            {defaultEngineerSignature && !engineerSignatureData && (
              <button
                type="button"
                onClick={() => setEngineerSignatureData(defaultEngineerSignature)}
                className="text-xs text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2 py-0.5 rounded font-bold transition"
              >
                Use Saved Signature
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="engineer-print-name-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Print Name
              </label>
              <input
                id="engineer-print-name-input"
                type="text"
                value={engineerSignedName}
                onChange={(e) => setEngineerSignedName(e.target.value)}
                placeholder="e.g. VIPUL PATEL"
                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-bold uppercase focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="engineer-date-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Issue Date
              </label>
              <input
                id="engineer-date-input"
                type="date"
                value={engineerSignDate}
                onChange={(e) => setEngineerSignDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-mono font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
              />
            </div>
          </div>

          <SignaturePad
            title="Engineer Signature"
            value={engineerSignatureData}
            onChange={setEngineerSignatureData}
            height={90}
          />
        </div>

        {/* Recipient Sign-off */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center">
              <UserCheck className="w-4 h-4 mr-1.5 text-slate-700" />
              Received By
            </h4>
            {setUnattendedVisit && (
              <label className="inline-flex items-center text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unattendedVisit}
                  onChange={(e) => setUnattendedVisit(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 mr-1.5"
                />
                No one present at visit
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="recipient-name-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Print Name
              </label>
              <input
                id="recipient-name-input"
                type="text"
                value={receivedByName}
                onChange={(e) => setReceivedByName(e.target.value)}
                placeholder="e.g. JAGJIT MADAN"
                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-bold uppercase focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="recipient-capacity-select" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Capacity
              </label>
              <select
                id="recipient-capacity-select"
                value={receivedByCapacity}
                onChange={(e) => setReceivedByCapacity(e.target.value as RecipientCapacity)}
                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
              >
                <option value="Tenant">Tenant</option>
                <option value="Agent">Agent</option>
                <option value="Landlord">Landlord</option>
                <option value="Home Owner">Home Owner</option>
              </select>
            </div>
          </div>

          <SignaturePad
            title="Recipient Signature"
            value={receivedBySignatureData}
            onChange={setReceivedBySignatureData}
            height={90}
          />
        </div>
      </div>

      {/* OTHER COMMENTS OR OBSERVATIONS */}
      {setOtherComments && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="other-comments-input" className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
              Other Comments or Observations (Printed on pad)
            </label>
            <span className="text-[11px] font-mono text-slate-400">Printed below signatures</span>
          </div>
          <textarea
            id="other-comments-input"
            rows={2}
            value={otherComments}
            onChange={(e) => setOtherComments(e.target.value)}
            placeholder="e.g. * ADVICE TO LANDLORD PUT EQUIPOTENTIAL BONDING&#10;* TIGHTNESS TEST RESULTS: START - 20.00 MBAR, FINISH - 20.00 MBAR, ZERO DROP OVER 2 MINS, SATISFACTORY"
            className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 uppercase"
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">Insert note:</span>
            <button
              type="button"
              onClick={() => {
                const note = formatTightnessNote(startMbar, finishMbar);
                // If comments already has a tightness test result line, replace it or append
                if (otherComments.includes('TIGHTNESS TEST RESULTS:')) {
                  const lines = otherComments.split('\n').filter(l => !l.includes('TIGHTNESS TEST RESULTS:'));
                  setOtherComments([...lines, note].filter(Boolean).join('\n'));
                } else {
                  setOtherComments((otherComments ? otherComments + '\n' : '') + note);
                }
              }}
              className="text-[11px] bg-amber-50 hover:bg-amber-100 text-amber-900 px-2.5 py-1 rounded-md border border-amber-300 font-mono font-bold transition flex items-center gap-1 shadow-2xs"
            >
              <Gauge className="w-3 h-3 text-amber-700" />
              + Tightness Test ({startMbar} / {finishMbar} mbar)
            </button>
            <button
              type="button"
              onClick={() =>
                setOtherComments(
                  (otherComments ? otherComments + '\n' : '') +
                    '* ADVICE TO LANDLORD PUT EQUIPOTENTIAL BONDING'
                )
              }
              className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-800 px-2 py-1 rounded border border-slate-300 font-mono transition"
            >
              + Advice: Equipotential Bonding
            </button>
            <button
              type="button"
              onClick={() =>
                setOtherComments(
                  (otherComments ? otherComments + '\n' : '') +
                    '* SMOKE & CO ALARMS TESTED AND OPERATIONAL AT TIME OF CHECK'
                )
              }
              className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-800 px-2 py-1 rounded border border-slate-300 font-mono transition"
            >
              + Alarms Tested OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
