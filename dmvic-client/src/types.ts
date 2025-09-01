/**
 * DMVIC API Types and Interfaces
 */

// X.509 Certificate Configuration
export interface CertificateConfig {
  certPath: string;
  keyPath: string;
  caPath?: string;
}

export interface LoginResponse {
  token: string;
  message: string;
  loginUserId: string;
  issueAt: string;
  expires: string;
  code: number;
  LoginHistoryId: number;
  firstName: string;
  lastName: string;
  loggedinEntityId: number;
  ApimSubscriptionKey?: string;
  IndustryTypeId: number;
}

export interface CertificateRequest {
  CertificateNumber: string;
}

export interface DmvicError {
  errorCode: string;
  errorText: string;
}

export type FlexibleDmvicError = DmvicError[];

export interface CallbackURL {
  URL: string;
}

export interface CertificateResponse {
  success: boolean;
  error?: FlexibleDmvicError;
  apiRequestNumber: string;
  inputs: CertificateRequest;
  callbackObj: CallbackURL;
}

export interface DoubleInsuranceDetails {
  CoverEndDate: string;
  InsuranceCertificateNo: string;
  MemberCompanyName: string;
  RegistrationNumber: string;
  ChassisNumber: string;
}

export interface InsuranceValidationRequest {
  vehicleRegistrationnumber: string;
  Chassisnumber: string;
  certificateNumber: string;
}

export interface InsuranceDetails {
  CertificateNumber: string;
  InsurancePolicyNumber: string;
  ValidFrom: string;
  ValidTill: string;
  Registrationnumber: string;
  InsuredBy: string;
  Chassisnumber: string;
  sInsuredName: string;
  Intermediary: string;
  IntermediaryIRA: string;
  CertificateStatus: string;
}

export interface InsuranceCallbackObj {
  validateInsurance: InsuranceDetails;
}

export interface InsuranceValidationResponse {
  inputs: InsuranceValidationRequest;
  error?: FlexibleDmvicError;
  success: boolean;
  apiRequestNumber: string;
  callbackObj: InsuranceCallbackObj;
}

export interface DoubleInsuranceRequest {
  policystartdate: string;
  policyenddate: string;
  vehicleregistrationnumber: string;
  chassisnumber: string;
}

export interface DoubleInsuranceCallbackObj {
  doubleInsurance: { [key: string]: DoubleInsuranceDetails };
}

export interface DoubleInsuranceResponse {
  Inputs: string;
  callbackObj: DoubleInsuranceCallbackObj;
  error?: FlexibleDmvicError;
  success: boolean;
  apiRequestNumber: string;
}

export interface CancellationRequest {
  CertificateNumber: string;
  CancelReasonID: number;
}

export interface CancellationCallbackObj {
  TransactionReferenceNumber: string;
}

export interface CancellationResponse {
  error?: FlexibleDmvicError;
  success: boolean;
  apiRequestNumber: string;
  Inputs: CancellationRequest;
  callbackObj: CancellationCallbackObj;
}

// Base issuance fields
export interface BaseIssuanceFields {
  MemberCompanyID: number;
  Typeofcover: number;
  Policyholder: string;
  policynumber: string;
  Commencingdate: string;
  Expiringdate: string;
  Registrationnumber: string;
  Chassisnumber: string;
  Phonenumber: string;
  Bodytype: string;
  Vehiclemake: string;
  Vehiclemodel: string;
  Enginenumber: string;
  Email: string;
  SumInsured: number;
  InsuredPIN: string;
}

export interface TypeAIssuanceRequest extends BaseIssuanceFields {
  TypeOfCertificate: number;
  Licensedtocarry: number;
}

export interface TypeBIssuanceRequest extends BaseIssuanceFields {
  VehicleType: number;
  Tonnage: number;
  Licensedtocarry: number;
}

export interface TypeCIssuanceRequest extends BaseIssuanceFields {
  // Type C uses only base fields
}

export interface TypeDIssuanceRequest extends BaseIssuanceFields {
  TypeOfCertificate: number;
  Licensedtocarry: number;
  Tonnage: number;
}

export interface IssuanceCallbackObj {
  issueCertificate: IssuanceDetails;
}

export interface IssuanceDetails {
  TransactionNumber: string;
  ActualCertificateNumber: string;
  Email: string;
}

export interface InsuranceResponse {
  Inputs: any;
  error?: FlexibleDmvicError;
  success: boolean;
  apiRequestNumber: string;
  callbackObj: IssuanceCallbackObj;
}

export interface ConfirmationRequest {
  certificateNumber: string;
}

// Stock response for member company stock
export interface StockResponse {
  success: boolean;
  error?: FlexibleDmvicError;
  apiRequestNumber: string;
  // Add specific stock fields as needed based on actual API response
}

// Configuration and environment types
export type Environment = "development" | "staging" | "production";

export interface DmvicCredentials {
  username: string;
  password: string;
}

// Updated configuration to include X.509 certificates
export interface DmvicConfig {
  environment?: Environment;
  baseURL: string;
  credentials: DmvicCredentials;
  clientId: string;
  timeout?: number;
  tokenTTL?: number;
  insecureSkipVerify?: boolean;
  debug?: boolean;
  certificates?: CertificateConfig; // X.509 certificate support
}
