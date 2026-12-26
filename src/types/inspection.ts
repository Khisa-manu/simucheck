export type TestStatus = 'Passed' | 'Failed' | 'Warning' | 'Not Tested';

export type InspectionClassification = 'GREEN' | 'AMBER' | 'RED';

export type HardwareCategory = 'Display & Touchscreen' | 'Camera' | 'Audio' | 'Other Hardware';

export type DataSourceKind = 'System-reported' | 'Device API' | 'User-entered' | 'Not available';

export type ImeiResponseOption =
  | 'Valid IMEI – model matches'
  | 'Valid IMEI – model does not match'
  | 'Invalid IMEI'
  | 'No response received'
  | 'Not yet checked';

export type NavTab = 'home' | 'inspect' | 'compare' | 'history' | 'settings';

export type InspectStep =
  | 'start'
  | 'device'
  | 'hardware'
  | 'battery'
  | 'security'
  | 'imei'
  | 'review'
  | 'report';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface InfoField {
  label: string;
  value: string;
  source: DataSourceKind;
  note?: string;
}

export interface DeviceProfile {
  manufacturer: string;
  brand: string;
  model: string;
  androidVersion: string;
  apiLevel: string;
  securityPatch: string;
  processor: string;
  ramTotal: string;
  ramAvailable: string;
  storageTotal: string;
  storageAvailable: string;
  screenResolution: string;
  screenDensity: string;
  architecture: string;
  batteryStatus: string;
  batteryTemperature: string;
  chargingStatus: string;
  fields: InfoField[];
  collectedAt: string;
}

export interface HardwareTestDefinition {
  id: string;
  category: HardwareCategory;
  title: string;
  shortDesc: string;
  instruction: string;
  requiresHumanConfirmation: boolean;
  interactiveType:
    | 'touch-grid'
    | 'multi-touch'
    | 'screen-color'
    | 'brightness'
    | 'dead-pixel'
    | 'camera-rear'
    | 'camera-front'
    | 'camera-capture'
    | 'speaker'
    | 'microphone'
    | 'earpiece'
    | 'vibration'
    | 'flashlight'
    | 'proximity'
    | 'accelerometer'
    | 'gyroscope'
    | 'compass'
    | 'fingerprint';
  optional?: boolean;
}

export interface HardwareTestResult {
  testId: string;
  title: string;
  category: HardwareCategory;
  status: TestStatus;
  detail: string;
  testedAt: string;
}

export interface BatteryReport {
  percentage: string;
  chargingState: string;
  temperature: string;
  voltage: string;
  technology: string;
  health: string;
  cycleCount: string;
  availableMemory: string;
  storageUsage: string;
  cpuInfo: string;
  thermalStatus: string;
  warnings: string[];
  checkedAt: string;
}

export interface SecurityCheckItem {
  id: string;
  title: string;
  status: TestStatus;
  value: string;
  explanation: string;
  source: DataSourceKind;
}

export interface ImeiVerificationRecord {
  imeiMasked: string;
  hasValidFormat: boolean;
  luhnValid: boolean;
  smsPreparedAt?: string;
  caResponse: ImeiResponseOption;
  returnedModel: string;
  notes: string;
  sourceLabel: 'User-reported CA response' | 'Not yet checked';
}

export interface InspectionReport {
  referenceId: string;
  createdAt: string;
  storageOrigin: 'Local device storage' | 'PaperGlow online service';
  inspectionLabel: string;
  device: DeviceProfile;
  hardwareResults: HardwareTestResult[];
  battery: BatteryReport;
  securityChecks: SecurityCheckItem[];
  imei: ImeiVerificationRecord;
  summary: {
    passedCount: number;
    failedCount: number;
    warningCount: number;
    notTestedCount: number;
    classification: InspectionClassification;
    headline: string;
    explanation: string;
  };
}

export interface BackendIntegrationStatus {
  onlineStorageConfigured: boolean;
  referenceLookupConfigured: boolean;
  paystackVerificationConfigured: boolean;
  endpointNote: string;
}
