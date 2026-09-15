export type YesNo = 'Yes' | 'No';
export type YesNoNA = 'Yes' | 'No' | 'N/A';
export type PassFailNA = 'Pass' | 'Fail' | 'N/A';
export type FlueType = 'OF' | 'RS' | 'FL' | ''; // OF: Open Flue, RS: Room Sealed, FL: Flueless
export type RecipientCapacity = 'Tenant' | 'Agent' | 'Landlord' | 'Home Owner';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Property {
  id: string;
  customer_id: string;
  name_and_title?: string; // e.g. "Mr & Mrs Tenant" or occupier
  address: string; // full address line
  postcode: string;
  tel?: string;
  is_rented: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ApplianceRecord {
  id: string;
  row_number: number; // 1 to 5
  location: string;
  make: string;
  model: string;
  type: string; // Boiler, Cooker, Fire, Water Heater, etc.
  flue_type: FlueType;
  operating_pressure: string; // e.g. "20 mbar" or "28 kW"
  safety_devices_correct: YesNoNA;
  // Flue Tests
  spillage_test: PassFailNA;
  smoke_pellet_test: PassFailNA;
  combustion_reading: string; // Ratio or CO/CO2
  initial_combustion_reading?: string;
  final_combustion_reading?: string;
  // Inspection Details
  satisfactory_termination: YesNoNA;
  flue_condition: PassFailNA;
  adequate_ventilation: YesNo;
  landlord_appliance: YesNoNA;
  inspected: YesNo;
  appliance_visual_check?: YesNo;
  appliance_serviced: YesNo;
  appliance_safe: YesNo;
}

export interface FaultRecord {
  id: string;
  row_number: number; // 1 to 5
  fault_details: string;
  rectification_work: string;
  warning_notice_issued: YesNoNA;
  warning_tag_fixed: YesNoNA;
}

export interface PipeworkChecks {
  visual_inspection_satisfactory: YesNo;
  emergency_control_accessible: YesNo;
  gas_tightness_satisfactory: YesNo;
  bonding_satisfactory: YesNo;
  warning_notice_issued?: YesNoNA;
  warning_tag_fixed?: YesNoNA;
  start_mbar?: string; // e.g. "20.0" or "20.78"
  finish_mbar?: string; // e.g. "20.0" or "20.58"
}

export interface SafetyAlarms {
  co_alarms_fitted: YesNoNA;
  co_alarms_in_date: YesNoNA;
  co_alarms_tested: YesNoNA;
  smoke_heat_alarms_fitted: YesNoNA;
}

export interface BusinessSettings {
  id: string;
  reg_no: string; // Gas Safe Register No
  engineer_name: string;
  gas_safe_licence_no: string;
  company_name: string;
  company_address: string;
  company_postcode: string;
  company_tel: string;
  default_signature_data?: string; // Data URL of signature
  updated_at?: string;
}

export interface Certificate {
  id: string;
  serial_no: string;
  certificate_date: string; // YYYY-MM-DD
  next_inspection_date: string; // usually +12 months

  // Customer & Property linkages
  customer_id: string;
  customer_name: string;
  property_id: string;

  // Registered Business Details
  business_reg_no: string;
  engineer_name: string;
  gas_safe_licence_no: string;
  company_name: string;
  company_address: string;
  company_postcode: string;
  company_tel: string;

  // Inspection Address Details
  inspection_rented: YesNo;
  inspection_name_title: string;
  inspection_address: string;
  inspection_postcode: string;
  inspection_tel: string;

  // Landlord / Client details (if different)
  landlord_different: boolean;
  landlord_name_title: string;
  landlord_address: string;
  landlord_postcode: string;
  landlord_tel: string;

  // Description of work carried out
  work_description: string;

  // Appliances (up to 5 rows in fixed CP12 layout)
  appliances: ApplianceRecord[];

  // Gas installation pipework
  pipework: PipeworkChecks;

  // Faults and rectification (matching rows)
  faults: FaultRecord[];

  // Summary & Sign-off
  appliances_tested_count: number;
  report_ref_no?: string; // e.g. "45C"
  alarms?: SafetyAlarms;
  other_comments?: string;
  unattended_visit?: boolean; // "No one present at time of visit"
  engineer_signed_name: string;
  engineer_signature_data?: string;
  engineer_sign_date: string;

  received_by_name: string;
  received_by_signature_data?: string;
  received_by_capacity: RecipientCapacity;
  received_by_date: string;

  created_at: string;
  updated_at: string;
}

export interface NewCertificateDraft extends Omit<Certificate, 'id' | 'created_at' | 'updated_at'> {
  id?: string;
}
