import React from 'react';
import { Certificate } from '../types';
import { formatUKPadDate } from '../utils/dateUtils';

export interface CertificateTemplateProps {
  certificate?: Partial<Certificate>;
  id?: string;
  blank?: boolean;
}

export const CertificateTemplate: React.FC<CertificateTemplateProps> = ({
  certificate: propCert,
  id = 'gas-safety-certificate-template',
  blank = false,
}) => {
  const certificate: Partial<Certificate> = propCert || {};

  // Checkbox box renderer
  const renderBox = (checked: boolean = false, label?: string) => (
    <span className="inline-flex items-center space-x-0.5 mx-0.5">
      {label && <span className="text-[6.5px] leading-none">{label}</span>}
      <span className="inline-flex items-center justify-center w-[11px] h-[11px] border border-black bg-white text-center leading-none text-[8.5px] font-bold">
        {!blank && checked ? '✓' : ''}
      </span>
    </span>
  );

  // Format date helper (returns full DD/MM/YYYY so it fills the box nicely)
  const formatDate = (dateStr?: string) => {
    if (blank || !dateStr) return '';
    return formatUKPadDate(dateStr, 'full');
  };

  const serialNumber = blank ? '' : certificate.serial_no || '';
  const reportRefPrefix = blank ? '' : certificate.report_ref_no || '';

  // 5 appliance rows
  const applianceRows = [0, 1, 2, 3, 4].map((idx) => {
    if (blank || !certificate.appliances) return undefined;
    return certificate.appliances[idx];
  });

  // 5 fault rows
  const faultRows = [0, 1, 2, 3, 4].map((idx) => {
    if (blank || !certificate.faults) return undefined;
    return certificate.faults[idx];
  });

  const nextCheckDate = blank ? '' : formatDate(certificate.next_inspection_date);

  const appliancesCount =
    !blank && certificate.appliances_tested_count !== undefined
      ? `${certificate.appliances_tested_count}`
      : !blank && certificate.appliances?.length
      ? `${certificate.appliances.length}`
      : '';

  return (
    <div
      id={id}
      className="gas-cert-page bg-white text-black font-sans text-[8px] leading-tight select-none print:shadow-none"
      style={{
        width: '297mm',
        height: '210mm',
        minWidth: '297mm',
        maxWidth: '297mm',
        minHeight: '210mm',
        maxHeight: '210mm',
        padding: '3mm 4mm',
        boxSizing: 'border-box',
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#ffffff',
        color: '#000000',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
      }}
    >
      {/* Outer Border Box */}
      <div className="w-full h-full border-[1.5px] border-black flex flex-col justify-between p-[2px] box-border">

        {/* 1. HEADER BAND: Full-width black bar across top */}
        <div>
          <div className="bg-black text-white px-2 py-1 flex items-center justify-between border-b border-black">
            {/* Left: Standard UK Gas Safety Form Ref (No Regin Logo) */}
            <div className="flex items-center space-x-1.5 flex-shrink-0">
              <span className="bg-neutral-800 border border-neutral-700 text-neutral-100 font-mono font-black text-[9px] px-2 py-0.5 tracking-wider uppercase rounded-xs">
                FORM REGP45
              </span>
            </div>

            {/* Centered: Large bold white text */}
            <div className="text-center flex-1 mx-2">
              <h1 className="text-[13px] font-black tracking-wider uppercase text-white font-sans">
                LANDLORD/HOME OWNER GAS SAFETY RECORD
              </h1>
            </div>

            {/* Right: Date of Inspection and Report Ref No box */}
            <div className="flex items-center space-x-1.5 flex-shrink-0">
              <div className="bg-white text-black border-[1.5px] border-black px-2 py-0.5 flex items-center space-x-1.5 shadow-2xs h-[25px]">
                <span className="text-[10px] font-black text-black whitespace-nowrap uppercase tracking-wider">Date:</span>
                <div className="border-[1.5px] border-black px-2 min-w-[102px] h-[21px] text-center font-mono font-black text-[14px] bg-neutral-50 flex items-center justify-center text-black tracking-normal leading-none font-bold">
                  {!blank ? formatDate(certificate.certificate_date || certificate.engineer_sign_date) : ''}
                </div>
              </div>

              <div className="bg-white text-black border-[1.5px] border-black px-1.5 py-0.5 flex items-center space-x-1.5 shadow-2xs h-[25px]">
                <span className="text-[8.5px] font-black text-black whitespace-nowrap">Report Ref No:</span>
                <div className="border border-black px-1.5 min-w-[34px] text-center font-mono font-black text-[9.5px] bg-neutral-50 h-[19px] flex items-center justify-center">
                  {reportRefPrefix}
                </div>
                <div className="border-2 border-red-600 bg-white px-1.5 min-w-[64px] text-center font-mono font-black text-[13px] text-red-600 tracking-wider h-[19px] flex items-center justify-center">
                  {serialNumber}
                </div>
              </div>
            </div>
          </div>

          {/* 2. INTRO STRIP: Thin bordered box below header with small centered text */}
          <div className="border-x border-b border-black py-0.5 px-2 bg-gray-50 text-[6.8px] leading-[9px] text-gray-800 text-center font-medium">
            This inspection is for gas safety purposes only to comply with the Gas Safety (Installation and Use) Regulations. Flues have been inspected visually and checked for satisfactory evacuation of products of combustion. A detailed internal inspection of the flue integrity, construction and lining has NOT been carried out.
          </div>
        </div>

        {/* 3. THREE-COLUMN INFO SECTION (Equal width, bordered boxes, left-aligned labels in bold) */}
        <div className="grid grid-cols-3 gap-1 mt-0.5">
          {/* Left box: REGISTERED BUSINESS DETAILS */}
          <div className="border border-black flex flex-col justify-between">
            <div className="bg-black text-white px-1.5 py-0.5 font-bold text-[7.5px] tracking-wide uppercase">
              REGISTERED BUSINESS DETAILS
            </div>
            <div className="p-1 space-y-0.5 text-[7.5px] flex-1">
              <div className="flex items-baseline">
                <span className="font-bold w-14 text-black flex-shrink-0">Reg No:</span>
                <span className="font-mono font-bold flex-1 border-b border-gray-300 min-h-[12px] px-1">
                  {!blank ? certificate.business_reg_no || '' : ''}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="font-bold w-14 text-black flex-shrink-0">Company:</span>
                <span className="font-semibold uppercase break-words leading-tight flex-1 border-b border-gray-300 min-h-[12px] px-1">
                  {!blank ? certificate.company_name || '' : ''}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="font-bold w-14 text-black flex-shrink-0">Address:</span>
                <span className="uppercase break-words leading-tight flex-1 border-b border-gray-300 min-h-[12px] px-1">
                  {!blank ? certificate.company_address || '' : ''}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-1">
                <div className="flex items-baseline flex-1">
                  <span className="font-bold w-14 text-black flex-shrink-0">Postcode:</span>
                  <span className="font-mono font-bold uppercase flex-1 border-b border-gray-300 min-h-[12px] px-1">
                    {!blank ? certificate.company_postcode || '' : ''}
                  </span>
                </div>
                <div className="flex items-baseline flex-1">
                  <span className="font-bold text-black mr-1 flex-shrink-0">Tel:</span>
                  <span className="font-mono flex-1 border-b border-gray-300 min-h-[12px] px-1">
                    {!blank ? certificate.company_tel || '' : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Middle box: INSPECTION/INSTALLATION ADDRESS */}
          <div className="border border-black flex flex-col justify-between">
            <div className="bg-black text-white px-1.5 py-0.5 font-bold text-[7.5px] tracking-wide uppercase">
              INSPECTION/INSTALLATION ADDRESS
            </div>
            <div className="p-1 space-y-0.5 text-[7.5px] flex-1">
              <div className="flex items-baseline">
                <span className="font-bold w-16 text-black flex-shrink-0">Name &amp; Title:</span>
                <span className="font-semibold uppercase break-words leading-tight flex-1 border-b border-gray-300 min-h-[12px] px-1">
                  {!blank ? certificate.inspection_name_title || '' : ''}
                </span>
              </div>
              <div className="flex items-baseline">
                <span className="font-bold w-16 text-black flex-shrink-0">Address:</span>
                <span className="uppercase break-words leading-tight flex-1 border-b border-gray-300 min-h-[12px] px-1">
                  {!blank ? certificate.inspection_address || '' : ''}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-1">
                <div className="flex items-baseline flex-1">
                  <span className="font-bold w-16 text-black flex-shrink-0">Postcode:</span>
                  <span className="font-mono font-bold uppercase flex-1 border-b border-gray-300 min-h-[12px] px-1">
                    {!blank ? certificate.inspection_postcode || '' : ''}
                  </span>
                </div>
                <div className="flex items-baseline flex-1">
                  <span className="font-bold text-black mr-1 flex-shrink-0">Tel:</span>
                  <span className="font-mono flex-1 border-b border-gray-300 min-h-[12px] px-1">
                    {!blank ? certificate.inspection_tel || '' : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right box: LANDLORD (OR AGENT) NAME & ADDRESS (if applicable) + Number of appliances tested */}
          <div className="border border-black flex flex-col justify-between">
            <div>
              <div className="bg-black text-white px-1.5 py-0.5 font-bold text-[7.5px] tracking-wide uppercase">
                LANDLORD (OR AGENT) NAME &amp; ADDRESS <span className="font-normal text-[6.5px] lowercase">(if applicable)</span>
              </div>
              <div className="p-1 space-y-0.5 text-[7.5px]">
                <div className="flex items-baseline">
                  <span className="font-bold w-16 text-black flex-shrink-0">Name &amp; Title:</span>
                  <span className="font-semibold uppercase break-words leading-tight flex-1 border-b border-gray-300 min-h-[12px] px-1">
                    {!blank
                      ? (certificate.inspection_rented === 'No'
                          ? certificate.customer_name || certificate.inspection_name_title || 'Owner Occupier'
                          : (certificate.landlord_different
                              ? certificate.landlord_name_title || certificate.customer_name || ''
                              : certificate.customer_name || ''))
                      : ''}
                  </span>
                </div>
                <div className="flex items-baseline">
                  <span className="font-bold w-16 text-black flex-shrink-0">Address:</span>
                  <span className="uppercase break-words leading-tight flex-1 border-b border-gray-300 min-h-[12px] px-1">
                    {!blank
                      ? (certificate.inspection_rented === 'No'
                          ? certificate.inspection_address || ''
                          : (certificate.landlord_different
                              ? certificate.landlord_address || certificate.inspection_address || ''
                              : certificate.inspection_address || ''))
                      : ''}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-1">
                  <div className="flex items-baseline flex-1">
                    <span className="font-bold w-16 text-black flex-shrink-0">Postcode:</span>
                    <span className="font-mono font-bold uppercase flex-1 border-b border-gray-300 min-h-[12px] px-1">
                      {!blank
                        ? (certificate.inspection_rented === 'No'
                            ? certificate.inspection_postcode || ''
                            : (certificate.landlord_different
                                ? certificate.landlord_postcode || certificate.inspection_postcode || ''
                                : certificate.inspection_postcode || ''))
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-baseline flex-1">
                    <span className="font-bold text-black mr-1 flex-shrink-0">Tel:</span>
                    <span className="font-mono flex-1 border-b border-gray-300 min-h-[12px] px-1">
                      {!blank
                        ? (certificate.inspection_rented === 'No'
                            ? certificate.inspection_tel || ''
                            : (certificate.landlord_different
                                ? certificate.landlord_tel || certificate.inspection_tel || ''
                                : certificate.inspection_tel || ''))
                        : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Number of appliances tested */}
            <div className="border-t border-black px-1.5 py-0.5 bg-gray-50 flex items-center justify-between text-[7px]">
              <span className="font-bold uppercase text-black">Number of appliances tested:</span>
              <div className="font-mono font-black text-[8.5px] px-2 min-w-[36px] text-center bg-white border border-black h-[14px] flex items-center justify-center">
                {appliancesCount}
              </div>
            </div>
          </div>
        </div>

        {/* 4. MAIN TABLE — APPLIANCE DETAILS / FLUE TESTS / INSPECTION DETAILS */}
        <div className="mt-0.5 border border-black">
          <table className="w-full border-collapse text-[6.8px] table-fixed">
            <thead>
              {/* Black grouped header row split into three sections */}
              <tr className="bg-black text-white text-center font-black text-[7px] uppercase tracking-wider">
                <th colSpan={7} className="border-r border-gray-400 py-0.5">APPLIANCE DETAILS</th>
                <th colSpan={4} className="border-r border-gray-400 py-0.5">FLUE TESTS</th>
                <th colSpan={8} className="py-0.5">INSPECTION DETAILS</th>
              </tr>
              {/* Row of smaller column headers */}
              <tr className="bg-gray-100 text-black border-b border-black text-center align-middle font-bold text-[6.2px] leading-tight">
                <th className="border-r border-black w-[13px] py-0.5">#</th>
                <th className="border-r border-black w-[66px] py-0.5 px-0.5">Location</th>
                <th className="border-r border-black w-[124px] py-0.5 px-0.5">Make and Model</th>
                <th className="border-r border-black w-[36px] py-0.5 px-0.5">Type</th>
                <th className="border-r border-black w-[34px] py-0.5 px-0.5">Flue Type<br/><span className="font-normal text-[5.2px]">OF/RS/FL</span></th>
                <th className="border-r border-black w-[48px] py-0.5 px-0.5">Operating pressure mbar or heat input kW/Btu-h</th>
                <th className="border-r border-black w-[40px] py-0.5 px-0.5">Safety device(s) correct operation<br/><span className="font-normal text-[5.2px]">Yes/No/NA</span></th>
                
                {/* FLUE TESTS */}
                <th className="border-r border-black w-[34px] py-0.5 px-0.5">Spillage test<br/><span className="font-normal text-[5.2px]">Pass/Fail/NA</span></th>
                <th className="border-r border-black w-[36px] py-0.5 px-0.5">Smoke pellet flue flow test<br/><span className="font-normal text-[5.2px]">Pass/Fail/NA</span></th>
                <th className="border-r border-black w-[42px] py-0.5 px-0.5">Initial combustion analyser reading</th>
                <th className="border-r border-black w-[42px] py-0.5 px-0.5">Final combustion analyser reading</th>
                
                {/* INSPECTION DETAILS */}
                <th className="border-r border-black w-[36px] py-0.5 px-0.5">Satisfactory termination<br/><span className="font-normal text-[5.2px]">Yes/No/NA</span></th>
                <th className="border-r border-black w-[36px] py-0.5 px-0.5">Flue visual condition<br/><span className="font-normal text-[5.2px]">Pass/Fail/NA</span></th>
                <th className="border-r border-black w-[32px] py-0.5 px-0.5">Adequate ventilation<br/><span className="font-normal text-[5.2px]">Yes/No</span></th>
                <th className="border-r border-black w-[34px] py-0.5 px-0.5">Landlord's appliance<br/><span className="font-normal text-[5.2px]">Yes/No/NA</span></th>
                <th className="border-r border-black w-[30px] py-0.5 px-0.5">Inspected<br/><span className="font-normal text-[5.2px]">Yes/No</span></th>
                <th className="border-r border-black w-[34px] py-0.5 px-0.5">Appliance Visual Check<br/><span className="font-normal text-[5.2px]">Yes/No</span></th>
                <th className="border-r border-black w-[32px] py-0.5 px-0.5">Appliance serviced<br/><span className="font-normal text-[5.2px]">Yes/No</span></th>
                <th className="w-[42px] py-0.5 px-0.5 font-black bg-gray-200">Appliance Safe to Use<br/><span className="font-normal text-[5.2px]">Yes/No</span></th>
              </tr>
            </thead>
            <tbody>
              {applianceRows.map((app, idx) => {
                const combinedMakeModel = app
                  ? `${app.make || ''} ${app.model || ''}`.trim()
                  : '';
                const initialReading =
                  app?.initial_combustion_reading ||
                  (app?.combustion_reading ? app.combustion_reading : '') ||
                  '';
                const finalReading =
                  app?.final_combustion_reading ||
                  (app?.combustion_reading ? app.combustion_reading : '') ||
                  '';

                // Ensure long model names and locations are fully visible without truncation
                const makeModelFontSize =
                  combinedMakeModel.length > 30
                    ? 'text-[5.5px]'
                    : combinedMakeModel.length > 22
                    ? 'text-[6px]'
                    : 'text-[6.5px]';

                const locationFontSize =
                  (app?.location?.length || 0) > 18
                    ? 'text-[5.8px]'
                    : 'text-[6.5px]';

                return (
                  <tr
                    key={idx}
                    className={`border-b border-black text-center min-h-[17px] ${
                      idx % 2 === 1 ? 'bg-gray-50/50' : 'bg-white'
                    }`}
                  >
                    <td className="border-r border-black font-bold bg-gray-100 text-[6.5px]">{idx + 1}</td>
                    <td className={`border-r border-black px-1 py-0.5 text-left font-medium uppercase whitespace-normal break-words leading-tight ${locationFontSize}`}>
                      {app?.location || ''}
                    </td>
                    <td className={`border-r border-black px-1 py-0.5 text-left font-bold uppercase whitespace-normal break-words leading-tight ${makeModelFontSize}`}>
                      {combinedMakeModel}
                    </td>
                    <td className="border-r border-black px-0.5 py-0.5 uppercase whitespace-normal break-words text-[6.5px] leading-tight">
                      {app?.type || ''}
                    </td>
                    <td className="border-r border-black px-0.5 font-bold">{app?.flue_type || ''}</td>
                    <td className="border-r border-black px-0.5 font-mono">{app?.operating_pressure || ''}</td>
                    <td className="border-r border-black px-0.5 font-bold">{app?.safety_devices_correct || ''}</td>
                    
                    {/* Flue Tests */}
                    <td className="border-r border-black px-0.5">{app?.spillage_test || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.smoke_pellet_test || ''}</td>
                    <td className="border-r border-black px-0.5 font-mono text-[6.2px]">{initialReading}</td>
                    <td className="border-r border-black px-0.5 font-mono text-[6.2px]">{finalReading}</td>
                    
                    {/* Inspection Details */}
                    <td className="border-r border-black px-0.5">{app?.satisfactory_termination || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.flue_condition || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.adequate_ventilation || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.landlord_appliance || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.inspected || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.appliance_visual_check || ''}</td>
                    <td className="border-r border-black px-0.5">{app?.appliance_serviced || ''}</td>
                    <td className="px-0.5 font-black text-[7px] uppercase">
                      {app?.appliance_safe || ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* 5. NOTE STRIP: Small italic text */}
          <div className="px-1.5 py-0.5 bg-gray-50 text-[6.5px] italic text-gray-800 border-t border-black text-center">
            For appliances not owned by the landlord the recorded 'Appliance Safe to Use' response is based on a visual check for obvious defects only.
          </div>
        </div>

        {/* 6. CHECKLIST ROW: Four bordered sections in a horizontal strip + two small boxes on far right */}
        <div className="grid grid-cols-12 gap-1 mt-0.5">
          {/* Item 1: Gas Installation Pipework: Satisfactory Visual Inspection */}
          <div className="col-span-3 border border-black p-1 flex items-center justify-between text-[6.8px]">
            <span className="font-bold leading-tight pr-1">Gas Installation Pipework: Satisfactory Visual Inspection</span>
            <div className="flex items-center flex-shrink-0 font-medium">
              {renderBox(!blank && certificate.pipework?.visual_inspection_satisfactory === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.pipework?.visual_inspection_satisfactory === 'No', 'No')}
            </div>
          </div>

          {/* Item 2: Emergency Control Accessible */}
          <div className="col-span-2 border border-black p-1 flex items-center justify-between text-[6.8px]">
            <span className="font-bold leading-tight pr-1">Emergency Control Accessible</span>
            <div className="flex items-center flex-shrink-0 font-medium">
              {renderBox(!blank && certificate.pipework?.emergency_control_accessible === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.pipework?.emergency_control_accessible === 'No', 'No')}
            </div>
          </div>

          {/* Item 3: Satisfactory Gas Tightness Test */}
          <div className="col-span-2 border border-black p-1 flex items-center justify-between text-[6.8px]">
            <span className="font-bold leading-tight pr-1">Satisfactory Gas Tightness Test</span>
            <div className="flex items-center flex-shrink-0 font-medium">
              {renderBox(!blank && certificate.pipework?.gas_tightness_satisfactory === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.pipework?.gas_tightness_satisfactory === 'No', 'No')}
            </div>
          </div>

          {/* Item 4: Equipotential Bonding Satisfactory */}
          <div className="col-span-2 border border-black p-1 flex items-center justify-between text-[6.8px]">
            <span className="font-bold leading-tight pr-1">Equipotential Bonding Satisfactory</span>
            <div className="flex items-center flex-shrink-0 font-medium">
              {renderBox(!blank && certificate.pipework?.bonding_satisfactory === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.pipework?.bonding_satisfactory === 'No', 'No')}
            </div>
          </div>

          {/* Far Right: WARNING NOTICE ISSUED & WARNING TAG OR LABEL FIXED */}
          <div className="col-span-3 border border-black p-0.5 flex flex-col justify-between text-[6.2px] bg-gray-50/70">
            <div className="flex items-center justify-between">
              <span className="font-black text-red-950 uppercase tracking-tight">WARNING NOTICE ISSUED</span>
              <div className="flex items-center flex-shrink-0">
                {renderBox(!blank && certificate.pipework?.warning_notice_issued === 'Yes', 'Yes')}
                {renderBox(!blank && certificate.pipework?.warning_notice_issued === 'No', 'No')}
                {renderBox(!blank && certificate.pipework?.warning_notice_issued === 'N/A', 'NA')}
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-gray-300 pt-0.5 mt-0.5">
              <span className="font-black uppercase tracking-tight text-gray-900">WARNING TAG or LABEL FIXED</span>
              <div className="flex items-center flex-shrink-0">
                {renderBox(!blank && certificate.pipework?.warning_tag_fixed === 'Yes', 'Yes')}
                {renderBox(!blank && certificate.pipework?.warning_tag_fixed === 'No', 'No')}
                {renderBox(!blank && certificate.pipework?.warning_tag_fixed === 'N/A', 'NA')}
              </div>
            </div>
          </div>
        </div>

        {/* 7. TWO-COLUMN TABLE: GIVE DETAILS OF ANY FAULTS | RECTIFICATION WORK CARRIED OUT */}
        <div className="mt-0.5 border border-black">
          <table className="w-full border-collapse text-[6.5px] table-fixed">
            <thead>
              <tr className="bg-black text-white text-center font-bold text-[7px]">
                <th className="w-[14px] border-r border-gray-400 py-0.5">#</th>
                <th className="border-r border-gray-400 py-0.5 uppercase tracking-wider">GIVE DETAILS OF ANY FAULTS</th>
                <th className="py-0.5 uppercase tracking-wider">RECTIFICATION WORK CARRIED OUT</th>
              </tr>
            </thead>
            <tbody>
              {faultRows.map((f, idx) => (
                <tr key={idx} className="border-b border-black text-left min-h-[13px] bg-white">
                  <td className="border-r border-black font-bold text-center bg-gray-100 text-[6.2px] w-[14px]">
                    {idx + 1}
                  </td>
                  <td className="border-r border-black px-1 font-medium uppercase text-[6.5px] whitespace-normal break-words leading-tight">
                    {!blank && f?.fault_details ? f.fault_details : ''}
                  </td>
                  <td className="px-1 font-medium uppercase text-[6.5px] whitespace-normal break-words leading-tight">
                    {!blank && f?.rectification_work ? f.rectification_work : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 8. ALARMS ROW: Four horizontal checkbox groups */}
        <div className="grid grid-cols-4 gap-1 mt-0.5 border border-black p-1 bg-white">
          <div className="flex items-center justify-between text-[6.4px] border-r border-black pr-1">
            <span className="leading-tight font-medium pr-1">Approved Audible CO Alarms Fitted &amp; Located Correctly</span>
            <div className="flex items-center flex-shrink-0">
              {renderBox(!blank && certificate.alarms?.co_alarms_fitted === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.alarms?.co_alarms_fitted === 'No', 'No')}
              {renderBox(!blank && certificate.alarms?.co_alarms_fitted === 'N/A', 'NA')}
            </div>
          </div>

          <div className="flex items-center justify-between text-[6.4px] border-r border-black pr-1 pl-1">
            <span className="leading-tight font-medium pr-1">Are CO Alarms in Date</span>
            <div className="flex items-center flex-shrink-0">
              {renderBox(!blank && certificate.alarms?.co_alarms_in_date === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.alarms?.co_alarms_in_date === 'No', 'No')}
              {renderBox(!blank && certificate.alarms?.co_alarms_in_date === 'N/A', 'NA')}
            </div>
          </div>

          <div className="flex items-center justify-between text-[6.4px] border-r border-black pr-1 pl-1">
            <span className="leading-tight font-medium pr-1">Testing of CO Alarms Satisfactory</span>
            <div className="flex items-center flex-shrink-0">
              {renderBox(!blank && certificate.alarms?.co_alarms_tested === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.alarms?.co_alarms_tested === 'No', 'No')}
              {renderBox(!blank && certificate.alarms?.co_alarms_tested === 'N/A', 'NA')}
            </div>
          </div>

          <div className="flex items-center justify-between text-[6.4px] pl-1">
            <span className="leading-tight font-medium pr-1">Smoke/Heat Alarms Located &amp; Fitted correctly</span>
            <div className="flex items-center flex-shrink-0">
              {renderBox(!blank && certificate.alarms?.smoke_heat_alarms_fitted === 'Yes', 'Yes')}
              {renderBox(!blank && certificate.alarms?.smoke_heat_alarms_fitted === 'No', 'No')}
              {renderBox(!blank && certificate.alarms?.smoke_heat_alarms_fitted === 'N/A', 'NA')}
            </div>
          </div>
        </div>

        {/* 9. BOTTOM SECTION: Three blocks side by side */}
        <div className="grid grid-cols-12 gap-1 mt-0.5">
          {/* Block 1: OTHER COMMENTS OR OBSERVATIONS — large blank lined box, black header */}
          <div className="col-span-4 border border-black flex flex-col justify-between">
            <div className="bg-black text-white px-1.5 py-0.5 font-bold uppercase text-[7.5px] tracking-wider">
              OTHER COMMENTS OR OBSERVATIONS
            </div>
            <div className="p-1.5 text-[10px] font-mono leading-snug font-bold uppercase flex-1 min-h-[50px] bg-white flex flex-col justify-start text-slate-950">
              {!blank && (certificate.other_comments || '').trim() ? (
                <div className="whitespace-pre-wrap text-[10.5px] font-bold text-slate-900 leading-normal">
                  {certificate.other_comments}
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  <div className="border-b border-gray-300 w-full h-[1px]" />
                  <div className="border-b border-gray-300 w-full h-[1px]" />
                  <div className="border-b border-gray-300 w-full h-[1px]" />
                </div>
              )}
            </div>
          </div>

          {/* Block 2: NEXT GAS SAFETY CHECK DUE BEFORE: — black box with a date field */}
          <div className="col-span-3 border-2 border-black bg-black text-white flex flex-col justify-between text-center">
            <div className="py-1 px-1 font-black uppercase text-[8.5px] tracking-wider leading-tight">
              NEXT GAS SAFETY CHECK DUE BEFORE:
            </div>
            <div className="bg-white text-black py-2 px-1 font-mono font-black text-[25px] tracking-wider border-t-2 border-black flex-1 flex items-center justify-center min-h-[46px]">
              {nextCheckDate || ''}
            </div>
          </div>

          {/* Block 3: ISSUED BY (GAS ENGINEER) & RECEIVED BY */}
          <div className="col-span-5 flex flex-col justify-between space-y-1">
            {/* Top sub-box: ISSUED BY (GAS ENGINEER) */}
            <div className="border border-black p-1 text-[7.2px] bg-white">
              <div className="bg-black text-white px-1 py-0.5 font-bold uppercase text-[7px] tracking-wider mb-1">
                ISSUED BY (GAS ENGINEER)
              </div>
              <div className="grid grid-cols-2 gap-1 mb-1">
                <div className="flex items-baseline">
                  <span className="font-bold w-16 text-black flex-shrink-0">Print Name:</span>
                  <span className="border-b border-gray-300 flex-1 px-1 font-semibold uppercase break-words leading-tight min-h-[12px]">
                    {!blank ? certificate.engineer_signed_name || certificate.engineer_name || '' : ''}
                  </span>
                </div>
                <div className="flex items-baseline">
                  <span className="font-bold w-16 text-black flex-shrink-0">Licence No:</span>
                  <span className="border-b border-gray-300 flex-1 px-1 font-mono font-bold min-h-[12px]">
                    {!blank ? certificate.gas_safe_licence_no || '' : ''}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <div className="flex items-baseline">
                  <span className="font-bold w-16 text-black flex-shrink-0">Signed:</span>
                  <div className="border-b border-gray-300 flex-1 min-h-[14px] px-1 flex items-center">
                    {!blank && certificate.engineer_signature_data ? (
                      <img
                        src={certificate.engineer_signature_data}
                        alt="Signature"
                        className="max-h-3.5 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : !blank && (certificate.engineer_signed_name || certificate.engineer_name) ? (
                      <span className="font-serif italic text-[7.5px] font-bold text-blue-900">
                        {certificate.engineer_signed_name || certificate.engineer_name}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-baseline">
                  <span className="font-bold w-16 text-black flex-shrink-0">Issue Date:</span>
                  <span className="border-b border-gray-300 flex-1 px-1 font-mono font-black text-[11px] text-black min-h-[14px] flex items-center">
                    {!blank ? formatDate(certificate.engineer_sign_date || certificate.certificate_date) : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom sub-box: RECEIVED BY */}
            <div className="border border-black p-1 text-[7.2px] bg-white">
              <div className="bg-black text-white px-1 py-0.5 font-bold uppercase text-[7px] tracking-wider flex justify-between items-center mb-1">
                <span>RECEIVED BY</span>
                <div className="flex items-center text-[6.2px] font-normal lowercase">
                  <span className="font-bold mr-1">No one present at time of visit</span>
                  {renderBox(!blank && !!certificate.unattended_visit)}
                </div>
              </div>
              <div className="flex items-baseline mb-1">
                <span className="font-bold w-16 text-black flex-shrink-0">Received By:</span>
                <div className="flex-1 text-[6.8px] flex items-center space-x-1.5">
                  {(['Tenant', 'Agent', 'Landlord', 'Home Owner'] as const).map((cap) => (
                    <span key={cap} className="inline-flex items-center space-x-0.5">
                      <span className="inline-flex items-center justify-center w-[9px] h-[9px] border border-black bg-white text-[7px] font-bold">
                        {!blank && (certificate.received_by_capacity || 'Tenant') === cap ? '✓' : ''}
                      </span>
                      <span>{cap}</span>
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <div className="col-span-5 flex items-baseline">
                  <span className="font-bold w-14 text-black flex-shrink-0">Name:</span>
                  <span className="border-b border-gray-300 flex-1 px-1 font-bold uppercase break-words leading-tight min-h-[12px]">
                    {!blank ? certificate.received_by_name || '' : ''}
                  </span>
                </div>
                <div className="col-span-4 flex items-baseline">
                  <span className="font-bold w-10 text-black flex-shrink-0">Signed:</span>
                  <div className="border-b border-gray-300 flex-1 min-h-[14px] px-1 flex items-center">
                    {!blank && certificate.received_by_signature_data ? (
                      <img
                        src={certificate.received_by_signature_data}
                        alt="Signature"
                        className="max-h-3.5 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : !blank && certificate.received_by_name ? (
                      <span className="font-serif italic text-[7.5px] text-gray-800">
                        {certificate.received_by_name}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="col-span-3 flex items-baseline">
                  <span className="font-bold w-8 text-black flex-shrink-0">Date:</span>
                  <span className="border-b border-gray-300 flex-1 px-1 font-mono font-black text-[11px] text-black min-h-[14px] flex items-center">
                    {!blank ? formatDate(certificate.received_by_date || certificate.certificate_date) : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 10. FOOTER: Copies, form code, warning notices note, Form Ref. REGP45, Regin Products Ltd */}
        <div className="flex justify-between items-center text-[6.2px] text-gray-700 px-1 pt-0.5 border-t border-black font-semibold">
          <div>
            Copies: <span className="font-bold text-black">White</span> - Landlord/Agent/Home Owner &nbsp;|&nbsp; <span className="font-bold text-black">Green</span> - Engineer &nbsp;|&nbsp; <span className="font-bold text-black">Pink</span> - Tenant (if rented)
          </div>
          <div className="font-mono text-gray-500">
            BF452409
          </div>
          <div className="italic text-gray-600">
            * If Warning Notice issued, refer to separate Warning Notice / Danger Do Not Use pad
          </div>
          <div className="font-bold text-black">
            Form Ref. REGP45 <span className="font-normal text-gray-600 ml-1">Gas Safety Record</span>
          </div>
        </div>

      </div>
    </div>
  );
};
