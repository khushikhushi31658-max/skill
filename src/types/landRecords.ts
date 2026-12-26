export type Gender = 'Male' | 'Female' | 'Other';

export type AreaUnit = 'Sq. Ft.' | 'Sq. Meters' | 'Acres' | 'Hectares' | 'Guntas';

export type LandType =
  | 'Agricultural'
  | 'Residential'
  | 'Commercial'
  | 'Industrial'
  | 'Institutional';

export type PlotStatus = 'Active' | 'Under Dispute' | 'Restricted' | 'Archived';

export type TransferStatus = 'Completed' | 'Verified' | 'Rolled Back';

export type DataSourceMode = 'preview' | 'live-api';

export interface Owner {
  ownerId: number;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  mobileNumber: string;
  email: string;
  address: string;
  registrationDate: string;
}

export interface Plot {
  plotId: number;
  surveyNumber: string;
  ownerId: number;
  landArea: number;
  areaUnit: AreaUnit;
  landType: LandType;
  village: string;
  taluk: string;
  district: string;
  state: string;
  registrationDate: string;
  landDescription: string;
  status: PlotStatus;
}

export interface Transfer {
  transferId: number;
  plotId: number;
  previousOwnerId: number;
  newOwnerId: number;
  transferDate: string;
  transferReason: string;
  transferStatus: TransferStatus;
}

export interface AdminUser {
  username: string;
  fullName: string;
  role: string;
  passwordHash: string;
}

export interface DashboardStats {
  totalRegisteredPlots: number;
  totalLandowners: number;
  totalLandTransfers: number;
  totalAvailablePlots: number;
}

export type NavSection =
  | 'dashboard'
  | 'owners'
  | 'plots'
  | 'transfers'
  | 'search'
  | 'history'
  | 'reports'
  | 'java-source'
  | 'settings';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}
