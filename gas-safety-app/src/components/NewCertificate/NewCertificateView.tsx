import React, { useState, useEffect } from 'react';
import { Certificate, Customer, Property, ApplianceRecord, FaultRecord, PipeworkChecks, BusinessSettings, RecipientCapacity, SafetyAlarms } from '../../types';
import { api } from '../../services/api';
import { CustomerPropertySection } from './CustomerPropertySection';
import { LandlordWorkSection } from './LandlordWorkSection';
import { ApplianceSection } from './ApplianceSection';
import { PipeworkFaultsSection } from './PipeworkFaultsSection';
import { SignOffSection } from './SignOffSection';
import { CertificatePreviewModal } from './CertificatePreviewModal';
import { PreviewVerificationStep } from './PreviewVerificationStep';
import { IssuedSuccessStep } from './IssuedSuccessStep';
import { CertificateTemplate } from '../CertificateTemplate';
import { generateCertificatePDF } from '../../utils/pdfGenerator';
import { getTodayDateString, calculateNextSafetyCheckDue, formatUKPadDate } from '../../utils/dateUtils';
import { formatTightnessNote, updateNotesWithTightness } from '../../utils/tightnessUtils';
import { Eye, Download, CheckCircle, AlertCircle, RefreshCw, Sparkles, Calendar, Clock, FileText, ArrowRight, ShieldCheck, Lock } from 'lucide-react';

export type CertWorkflowStage = 'edit' | 'preview' | 'issued';

interface NewCertificateViewProps {
  onCertificateSaved?: (cert: Certificate) => void;
  prefillCertificate?: Certificate | null;
  onViewCertificatesList?: () => void;
}

export const NewCertificateView: React.FC<NewCertificateViewProps> = ({
  onCertificateSaved,
  prefillCertificate,
  onViewCertificatesList,
}) => {
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessCert, setSaveSuccessCert] = useState<Certificate | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [previewInitialBlank, setPreviewInitialBlank] = useState<boolean>(false);
  const [stage, setStage] = useState<CertWorkflowStage>('edit');

  // Form State - Auto-filled with today's date & 12-month due before date
  const [serialNo, setSerialNo] = useState<string>('');
  const initialToday = getTodayDateString();
  const [certificateDate, setCertificateDate] = useState<string>(initialToday);
  const [nextInspectionDate, setNextInspectionDate] = useState<string>(
    calculateNextSafetyCheckDue(initialToday, 'minusOneDay')
  );
  const [reportRefNo, setReportRefNo] = useState<string>('45C');

  // Customer & Property
  const [customerName, setCustomerName] = useState<string>('');
  const [customerId, setCustomerId] = useState<string>('');
  const [propertyId, setPropertyId] = useState<string>('');
  const [inspectionAddress, setInspectionAddress] = useState<string>('');
  const [inspectionPostcode, setInspectionPostcode] = useState<string>('');
  const [inspectionTel, setInspectionTel] = useState<string>('');
  const [inspectionNameTitle, setInspectionNameTitle] = useState<string>('');
  const [inspectionRented, setInspectionRented] = useState<'Yes' | 'No'>('Yes');

  // Landlord details (if different)
  const [landlordDifferent, setLandlordDifferent] = useState<boolean>(false);
  const [landlordNameTitle, setLandlordNameTitle] = useState<string>('');
  const [landlordAddress, setLandlordAddress] = useState<string>('');
  const [landlordPostcode, setLandlordPostcode] = useState<string>('');
  const [landlordTel, setLandlordTel] = useState<string>('');

  // Appliances - Blank initial state so engineer enters real data via dropdowns or typing
  const [appliances, setAppliances] = useState<ApplianceRecord[]>([
    {
      id: 'app-1',
      row_number: 1,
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
      initial_combustion_reading: '',
      final_combustion_reading: '',
      satisfactory_termination: 'Yes',
      flue_condition: 'Pass',
      adequate_ventilation: 'Yes',
      landlord_appliance: 'Yes',
      inspected: 'Yes',
      appliance_visual_check: 'Yes',
      appliance_serviced: 'Yes',
      appliance_safe: 'Yes',
    },
  ]);

  // Pipework checks
  const [pipework, setPipework] = useState<PipeworkChecks>({
    visual_inspection_satisfactory: 'Yes',
    emergency_control_accessible: 'Yes',
    gas_tightness_satisfactory: 'Yes',
    bonding_satisfactory: 'Yes',
    warning_notice_issued: 'No',
    warning_tag_fixed: 'No',
    start_mbar: '',
    finish_mbar: '',
  });

  const [startMbar, setStartMbar] = useState<string>('');
  const [finishMbar, setFinishMbar] = useState<string>('');

  // Alarms
  const [alarms, setAlarms] = useState<SafetyAlarms>({
    co_alarms_fitted: 'Yes',
    co_alarms_in_date: 'Yes',
    co_alarms_tested: 'Yes',
    smoke_heat_alarms_fitted: 'Yes',
  });

  // Observations
  const [otherComments, setOtherComments] = useState<string>(
    '* ADVICE TO LANDLORD PUT EQUIPOTENTIAL BONDING'
  );

  const handleSyncTightnessNote = (start: string, finish: string) => {
    setOtherComments((prev) => updateNotesWithTightness(prev, start, finish));
  };

  // Faults
  const [faults, setFaults] = useState<FaultRecord[]>([]);

  // Sign-off
  const [engineerSignedName, setEngineerSignedName] = useState<string>('');
  const [engineerSignatureData, setEngineerSignatureData] = useState<string>('');
  const [engineerSignDate, setEngineerSignDate] = useState<string>(initialToday);
  const [receivedByName, setReceivedByName] = useState<string>('');
  const [receivedBySignatureData, setReceivedBySignatureData] = useState<string>('');
  const [receivedByCapacity, setReceivedByCapacity] = useState<RecipientCapacity>('Tenant');
  const [receivedByDate, setReceivedByDate] = useState<string>(initialToday);
  const [unattendedVisit, setUnattendedVisit] = useState<boolean>(false);

  // Handler to update certificate date and automatically recalculate Next Check Due Before
  const handleCertDateChange = (newDate: string) => {
    setCertificateDate(newDate);
    setEngineerSignDate(newDate);
    setReceivedByDate(newDate);
    if (newDate) {
      const dueBefore = calculateNextSafetyCheckDue(newDate, 'minusOneDay');
      setNextInspectionDate(dueBefore);
    }
  };

  // Load initial settings and serial number
  useEffect(() => {
    let isMounted = true;
    const initData = async () => {
      try {
        const [settingsData, nextSerial] = await Promise.all([
          api.getSettings(),
          api.getNextSerialNo(),
        ]);
        if (isMounted) {
          setSettings(settingsData);
          if (!serialNo) setSerialNo(nextSerial);
          if (!engineerSignedName) setEngineerSignedName(settingsData.engineer_name);
          if (!engineerSignatureData && settingsData.default_signature_data) {
            setEngineerSignatureData(settingsData.default_signature_data);
          }
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error initializing form data:', err);
        if (isMounted) setIsLoading(false);
      }
    };
    initData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handle prefill / copy from previous certificate
  useEffect(() => {
    if (prefillCertificate) {
      applyCertificateData(prefillCertificate, true);
    }
  }, [prefillCertificate]);

  const applyCertificateData = (source: Certificate, isCopy = false) => {
    setCustomerName(source.customer_name || '');
    setCustomerId(source.customer_id || '');
    setPropertyId(source.property_id || '');
    setInspectionAddress(source.inspection_address || '');
    setInspectionPostcode(source.inspection_postcode || '');
    setInspectionTel(source.inspection_tel || '');
    setInspectionNameTitle(source.inspection_name_title || '');
    setInspectionRented(source.inspection_rented || 'Yes');

    setLandlordDifferent(!!source.landlord_different);
    setLandlordNameTitle(source.landlord_name_title || '');
    setLandlordAddress(source.landlord_address || '');
    setLandlordPostcode(source.landlord_postcode || '');
    setLandlordTel(source.landlord_tel || '');

    setAppliances(source.appliances ? [...source.appliances] : []);
    const sourceStart = source.pipework?.start_mbar || '';
    const sourceFinish = source.pipework?.finish_mbar || '';
    setStartMbar(sourceStart);
    setFinishMbar(sourceFinish);
    setPipework(source.pipework ? { ...source.pipework } : {
      visual_inspection_satisfactory: 'Yes',
      emergency_control_accessible: 'Yes',
      gas_tightness_satisfactory: 'Yes',
      bonding_satisfactory: 'Yes',
      warning_notice_issued: 'No',
      warning_tag_fixed: 'No',
      start_mbar: sourceStart,
      finish_mbar: sourceFinish,
    });
    if (source.alarms) {
      setAlarms({ ...source.alarms });
    }
    if (source.other_comments) {
      setOtherComments(source.other_comments);
    }
    setUnattendedVisit(!!source.unattended_visit);
    setFaults(source.faults ? [...source.faults] : []);

    if (!isCopy) {
      setSerialNo(source.serial_no || '');
      setReportRefNo(source.report_ref_no || '45C');
      setCertificateDate(source.certificate_date || '');
      setNextInspectionDate(source.next_inspection_date || '');
      setEngineerSignedName(source.engineer_signed_name || source.engineer_name || '');
      setEngineerSignatureData(source.engineer_signature_data || '');
      setEngineerSignDate(source.engineer_sign_date || '');
      setReceivedByName(source.received_by_name || '');
      setReceivedBySignatureData(source.received_by_signature_data || '');
      setReceivedByCapacity(source.received_by_capacity || 'Tenant');
      setReceivedByDate(source.received_by_date || '');
    } else {
      // If copying previous certificate, keep fresh inspection date & serial number!
      const today = getTodayDateString();
      setCertificateDate(today);
      setEngineerSignDate(today);
      setReceivedByDate(today);
      const nextD = calculateNextSafetyCheckDue(today, 'minusOneDay');
      setNextInspectionDate(nextD);
      // Fetch fresh serial
      api.getNextSerialNo().then(setSerialNo).catch(() => {});
    }
  };

  // Compile current certificate object
  const currentCertificate: Certificate = {
    id: prefillCertificate?.id || '',
    serial_no: serialNo,
    report_ref_no: reportRefNo,
    certificate_date: certificateDate,
    next_inspection_date: nextInspectionDate,

    customer_id: customerId,
    customer_name: customerName,
    property_id: propertyId,

    business_reg_no: settings?.reg_no || '',
    engineer_name: settings?.engineer_name || '',
    gas_safe_licence_no: settings?.gas_safe_licence_no || '',
    company_name: settings?.company_name || '',
    company_address: settings?.company_address || '',
    company_postcode: settings?.company_postcode || '',
    company_tel: settings?.company_tel || '',

    inspection_rented: inspectionRented,
    inspection_name_title: inspectionNameTitle,
    inspection_address: inspectionAddress,
    inspection_postcode: inspectionPostcode,
    inspection_tel: inspectionTel,

    landlord_different: landlordDifferent,
    landlord_name_title: landlordNameTitle,
    landlord_address: landlordAddress,
    landlord_postcode: landlordPostcode,
    landlord_tel: landlordTel,

    work_description: '',
    appliances: appliances,
    pipework: { ...pipework, start_mbar: startMbar, finish_mbar: finishMbar },
    alarms: alarms,
    other_comments: otherComments,
    unattended_visit: unattendedVisit,
    faults: faults,
    appliances_tested_count: appliances.length,

    engineer_signed_name: engineerSignedName || settings?.engineer_name || '',
    engineer_signature_data: engineerSignatureData,
    engineer_sign_date: engineerSignDate || certificateDate,

    received_by_name: receivedByName,
    received_by_signature_data: receivedBySignatureData,
    received_by_capacity: receivedByCapacity,
    received_by_date: receivedByDate || certificateDate,

    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Validation
  const validateForm = (): boolean => {
    const errors: string[] = [];
    if (!customerName.trim()) {
      errors.push('Customer Name is required');
    }
    if (!inspectionAddress.trim()) {
      errors.push('Inspection Address is required');
    }
    if (!inspectionPostcode.trim()) {
      errors.push('Inspection Postcode is required');
    }
    if (appliances.length === 0) {
      errors.push('At least one appliance must be listed on the certificate');
    }
    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleProceedToPreview = () => {
    if (validateForm()) {
      setStage('preview');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveAndIssue = async () => {
    try {
      setIsSaving(true);
      const result = await api.saveCertificate(currentCertificate);
      setSaveSuccessCert(result.certificate);

      if (onCertificateSaved) {
        onCertificateSaved(result.certificate);
      }
      setStage('issued');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Error saving certificate:', err);
      alert(`Error saving certificate: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForm = async () => {
    const nextSerial = await api.getNextSerialNo();
    const today = getTodayDateString();
    setSaveSuccessCert(null);
    setIsPreviewOpen(false);
    setStage('edit');
    setSerialNo(nextSerial);
    setCertificateDate(today);
    setNextInspectionDate(calculateNextSafetyCheckDue(today, 'minusOneDay'));
    setEngineerSignDate(today);
    setReceivedByDate(today);
    setCustomerName('');
    setCustomerId('');
    setPropertyId('');
    setInspectionAddress('');
    setInspectionPostcode('');
    setInspectionTel('');
    setInspectionNameTitle('');
    setInspectionRented('Yes');
    setLandlordDifferent(false);
    setLandlordNameTitle('');
    setLandlordAddress('');
    setLandlordPostcode('');
    setLandlordTel('');
    setReceivedByName('');
    setReceivedBySignatureData('');
    setFaults([]);
    setStartMbar('');
    setFinishMbar('');
    setPipework({
      visual_inspection_satisfactory: 'Yes',
      emergency_control_accessible: 'Yes',
      gas_tightness_satisfactory: 'Yes',
      bonding_satisfactory: 'Yes',
      warning_notice_issued: 'No',
      warning_tag_fixed: 'No',
      start_mbar: '',
      finish_mbar: '',
    });
    setOtherComments('* ADVICE TO LANDLORD PUT EQUIPOTENTIAL BONDING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin mr-2 text-amber-500" />
        <span className="font-semibold text-sm">Loading questionnaire &amp; engineer settings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-12 px-2.5 sm:px-6">
      {/* Top Banner / Utility Header */}
      <div className="pt-2 sm:pt-3 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-b border-slate-200/90 mb-4">
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <h1 className="text-lg sm:text-2xl font-black text-slate-950 tracking-tight">
              Gas Safety Certificate (CP12)
            </h1>
            <span className="hidden sm:inline-block text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-700 flex-shrink-0">
              REGP45 Standard
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            UK Landlord &amp; Homeowner Gas Safety Inspection Record
          </p>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setPreviewInitialBlank(true);
              setIsPreviewOpen(true);
            }}
            className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95 cursor-pointer"
            title="View or print blank official UK REGP45 compliance form"
          >
            <FileText className="w-4 h-4 text-slate-700" />
            <span>Blank REGP45 Form</span>
          </button>

          {stage === 'edit' ? (
            <button
              type="button"
              onClick={handleProceedToPreview}
              className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-amber-400" />
              <span>Preview &amp; Double-Check</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setStage('edit');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-900 rounded-lg text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95 cursor-pointer"
            >
              <span>Edit Details</span>
            </button>
          )}
        </div>
      </div>

      {/* Workflow Progress Stepper (3 Sections: Form -> Preview & Confirm -> Save & Issued) */}
      <div className="mb-6 bg-white border border-slate-200/90 rounded-2xl p-2 sm:p-2.5 shadow-xs">
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3 text-center">
          {/* Step 1: Details */}
          <button
            type="button"
            onClick={() => {
              if (stage !== 'issued') {
                setStage('edit');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            disabled={stage === 'issued'}
            className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              stage === 'edit'
                ? 'bg-slate-900 text-white shadow-2xs'
                : stage !== 'edit'
                ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 cursor-pointer'
                : 'text-slate-400'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono flex-shrink-0 ${
                stage === 'edit'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-emerald-600 text-white font-black'
              }`}
            >
              {stage !== 'edit' ? '✓' : '1'}
            </span>
            <span className="hidden sm:inline">1. Fill Form</span>
            <span className="sm:hidden text-xs">1. Form</span>
          </button>

          {/* Step 2: Preview & Confirm */}
          <button
            type="button"
            onClick={() => {
              if (stage === 'edit') {
                handleProceedToPreview();
              }
            }}
            disabled={stage === 'issued'}
            className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
              stage === 'preview'
                ? 'bg-slate-900 text-white shadow-2xs'
                : stage === 'issued'
                ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 cursor-pointer'
                : 'text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono flex-shrink-0 ${
                stage === 'preview'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : stage === 'issued'
                  ? 'bg-emerald-600 text-white font-black'
                  : 'bg-slate-200 text-slate-600 font-bold'
              }`}
            >
              {stage === 'issued' ? '✓' : '2'}
            </span>
            <span className="hidden sm:inline">2. Preview &amp; Confirm</span>
            <span className="sm:hidden text-xs">2. Preview</span>
          </button>

          {/* Step 3: Save & Issued */}
          <div
            className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold ${
              stage === 'issued'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-400 bg-slate-50'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono flex-shrink-0 ${
                stage === 'issued'
                  ? 'bg-white text-emerald-800 font-black'
                  : 'bg-slate-200 text-slate-600 font-bold'
              }`}
            >
              3
            </span>
            <span className="hidden sm:inline">3. Save &amp; Issued</span>
            <span className="sm:hidden text-xs">3. Issued</span>
          </div>
        </div>
      </div>

      {/* RENDER STAGES */}
      {stage === 'preview' && (
        <PreviewVerificationStep
          certificate={currentCertificate}
          onBackToEdit={() => {
            setStage('edit');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onConfirmAndIssue={handleSaveAndIssue}
          isSaving={isSaving}
          startMbar={startMbar}
          finishMbar={finishMbar}
        />
      )}

      {stage === 'issued' && (
        <IssuedSuccessStep
          certificate={saveSuccessCert || currentCertificate}
          onResetForNewCertificate={handleResetForm}
          onViewCertificatesList={onViewCertificatesList}
        />
      )}

      {stage === 'edit' && (
        <>
          {/* Validation Errors Notice */}
          {validationErrors.length > 0 && (
            <div className="mb-5 p-3.5 bg-rose-50/90 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2.5 shadow-2xs">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-bold mb-1 tracking-wide uppercase text-[11px] text-rose-900">Please check required fields:</div>
                <ul className="list-disc list-inside space-y-0.5 text-rose-700">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

      {/* Save Success Banner */}
      {saveSuccessCert && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-300 rounded-xl shadow-2xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base">
                Certificate #{saveSuccessCert.serial_no} Saved &amp; PDF Generated!
              </div>
              <div className="text-xs text-emerald-800 mt-0.5">
                Saved for <span className="font-semibold">{saveSuccessCert.customer_name}</span> ({saveSuccessCert.inspection_address})
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetForm}
            className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition shadow-2xs"
          >
            Start Next Certificate
          </button>
        </div>
      )}

      {/* Main Questionnaire Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleProceedToPreview();
        }}
        className="space-y-5"
      >
        {/* Step 1: Customer & Property (Requirement 1, 2, 3, 7) */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center space-x-2.5 mb-3.5 pb-2.5 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-slate-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
              1
            </span>
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Customer &amp; Inspection Property
            </h2>
          </div>

          <CustomerPropertySection
            customerName={customerName}
            setCustomerName={setCustomerName}
            customerId={customerId}
            setCustomerId={setCustomerId}
            propertyId={propertyId}
            setPropertyId={setPropertyId}
            inspectionAddress={inspectionAddress}
            setInspectionAddress={setInspectionAddress}
            inspectionPostcode={inspectionPostcode}
            setInspectionPostcode={setInspectionPostcode}
            inspectionTel={inspectionTel}
            setInspectionTel={setInspectionTel}
            inspectionNameTitle={inspectionNameTitle}
            setInspectionNameTitle={setInspectionNameTitle}
            inspectionRented={inspectionRented}
            setInspectionRented={setInspectionRented}
            onCopyPreviousCertificate={(prev) => applyCertificateData(prev, true)}
          />
        </section>

        {/* Step 2: Landlord Details (if rented) */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center space-x-2.5 mb-3.5 pb-2.5 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-slate-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
              2
            </span>
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              {inspectionRented === 'Yes' ? 'Landlord / Managing Agent Details' : 'Property Ownership (Owner-Occupied)'}
            </h2>
          </div>

          <LandlordWorkSection
            inspectionRented={inspectionRented}
            landlordDifferent={landlordDifferent}
            setLandlordDifferent={setLandlordDifferent}
            landlordNameTitle={landlordNameTitle}
            setLandlordNameTitle={setLandlordNameTitle}
            landlordAddress={landlordAddress}
            setLandlordAddress={setLandlordAddress}
            landlordPostcode={landlordPostcode}
            setLandlordPostcode={setLandlordPostcode}
            landlordTel={landlordTel}
            setLandlordTel={setLandlordTel}
            customerName={customerName}
            inspectionAddress={inspectionAddress}
            inspectionPostcode={inspectionPostcode}
            inspectionTel={inspectionTel}
          />
        </section>

        {/* Step 3: Appliance Details & Flue Tests (Requirement 6) */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center space-x-2.5 mb-3.5 pb-2.5 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-slate-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
              3
            </span>
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Appliances &amp; Flue Inspections
            </h2>
          </div>

          <ApplianceSection
            appliances={appliances}
            setAppliances={setAppliances}
          />
        </section>

        {/* Step 4: Pipework & Faults */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center space-x-2.5 mb-3.5 pb-2.5 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-slate-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
              4
            </span>
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Pipework, Warning Notices &amp; Faults
            </h2>
          </div>

          <PipeworkFaultsSection
            pipework={pipework}
            setPipework={setPipework}
            faults={faults}
            setFaults={setFaults}
            startMbar={startMbar}
            setStartMbar={setStartMbar}
            finishMbar={finishMbar}
            setFinishMbar={setFinishMbar}
            onSyncTightnessNote={handleSyncTightnessNote}
          />
        </section>

        {/* Step 5: Sign-Off & Dates */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center space-x-2.5 mb-3.5 pb-2.5 border-b border-slate-100">
            <span className="w-6 h-6 rounded-md bg-slate-900 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
              5
            </span>
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Dates, Alarms &amp; Sign-Off
            </h2>
          </div>

          <SignOffSection
            serialNo={serialNo}
            setSerialNo={setSerialNo}
            certificateDate={certificateDate}
            setCertificateDate={handleCertDateChange}
            nextInspectionDate={nextInspectionDate}
            setNextInspectionDate={setNextInspectionDate}
            engineerSignedName={engineerSignedName}
            setEngineerSignedName={setEngineerSignedName}
            engineerSignatureData={engineerSignatureData}
            setEngineerSignatureData={setEngineerSignatureData}
            engineerSignDate={engineerSignDate}
            setEngineerSignDate={setEngineerSignDate}
            receivedByName={receivedByName}
            setReceivedByName={setReceivedByName}
            receivedBySignatureData={receivedBySignatureData}
            setReceivedBySignatureData={setReceivedBySignatureData}
            receivedByCapacity={receivedByCapacity}
            setReceivedByCapacity={setReceivedByCapacity}
            receivedByDate={receivedByDate}
            setReceivedByDate={setReceivedByDate}
            unattendedVisit={unattendedVisit}
            setUnattendedVisit={setUnattendedVisit}
            alarms={alarms}
            setAlarms={setAlarms}
            otherComments={otherComments}
            setOtherComments={setOtherComments}
            defaultEngineerSignature={settings?.default_signature_data}
            startMbar={startMbar}
            setStartMbar={setStartMbar}
            finishMbar={finishMbar}
            setFinishMbar={setFinishMbar}
          />
        </section>

        {/* Bottom Form Actions */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-100 p-4 rounded-2xl border border-slate-300 shadow-2xs">
          <div className="text-xs text-slate-600 text-center sm:text-left font-medium">
            <span className="font-bold text-slate-800">Next Step:</span> Double-check all details in Preview mode before confirming.
          </div>

          <div className="flex items-center space-x-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleProceedToPreview}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 px-7 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs sm:text-sm font-black shadow-md transition active:scale-95 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Certificate &amp; Double-Check Details</span>
              <ArrowRight className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>
      </form>
    </>
  )}

      {/* Off-screen fixed template for reliable PDF generation */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: '-99999px',
          width: '297mm',
          height: '210mm',
          overflow: 'hidden',
          pointerEvents: 'none',
          zIndex: -9999,
        }}
      >
        <CertificateTemplate
          certificate={currentCertificate}
          id="preview-cert-template"
        />
      </div>

      {/* Fixed Template Preview Modal for Blank Form */}
      <CertificatePreviewModal
        certificate={currentCertificate}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onSaveAndGenerate={handleSaveAndIssue}
        isSaving={isSaving}
        isSaved={!!saveSuccessCert}
        initialBlank={previewInitialBlank}
      />
    </div>
  );
};
