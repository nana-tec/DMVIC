/**
 * DMVIC Client Implementation with X.509 Certificate Support using native fetch only
 */

import { createWriteStream, mkdirSync, readFileSync } from "fs";
import { Agent as HttpsAgent } from "https";
import {
  DmvicConfig,
  LoginResponse,
  CertificateResponse,
  CancellationResponse,
  InsuranceValidationRequest,
  InsuranceValidationResponse,
  DoubleInsuranceRequest,
  DoubleInsuranceResponse,
  TypeAIssuanceRequest,
  TypeBIssuanceRequest,
  TypeCIssuanceRequest,
  TypeDIssuanceRequest,
  InsuranceResponse,
  ConfirmationRequest,
  StockResponse,
} from "./types";
import {
  API_ENDPOINTS,
  DEFAULT_TIMEOUT,
  DEFAULT_TOKEN_TTL,
  DMVIC_ERROR_CODES,
  ENDPOINTS,
  ERROR_CODES,
} from "./constants";
import { DmvicError } from "./errors";
import { TTLCache } from "./cache";
import {
  validateTypeARequest,
  validateTypeBRequest,
  validateTypeCRequest,
  validateTypeDRequest,
} from "./utils";
import axios, { AxiosRequestConfig } from "axios";
import path from "path";

export interface IDmvicClient {
  login(): Promise<string>;
  getCertificate(certificateNumber: string): Promise<CertificateResponse>;
  cancelCertificate(
    certificateNumber: string,
    reasonID: number,
  ): Promise<CancellationResponse>;
  validateInsurance(
    req: InsuranceValidationRequest,
  ): Promise<InsuranceValidationResponse>;
  validateDoubleInsurance(
    req: DoubleInsuranceRequest,
  ): Promise<DoubleInsuranceResponse>;
  issueTypeACertificate(req: TypeAIssuanceRequest): Promise<InsuranceResponse>;
  issueTypeBCertificate(req: TypeBIssuanceRequest): Promise<InsuranceResponse>;
  issueTypeCCertificate(req: TypeCIssuanceRequest): Promise<InsuranceResponse>;
  issueTypeDCertificate(req: TypeDIssuanceRequest): Promise<InsuranceResponse>;
  confirmCertificateIssuance(
    req: ConfirmationRequest,
  ): Promise<InsuranceResponse>;
  getMemberCompanyStock(memberCompanyID: number): Promise<StockResponse>;
  getToken(): string;
  isTokenValid(): boolean;
}

export class DmvicClient implements IDmvicClient {
  private config: DmvicConfig;
  private tokenCache: TTLCache<string, string>;
  private baseURL: string;
  private httpsAgent?: HttpsAgent;

  constructor(config: DmvicConfig) {
    this.config = {
      ...config,
      timeout: config.timeout ?? DEFAULT_TIMEOUT,
    };

    this.baseURL =
      config.environment == "production" ? ENDPOINTS.production : ENDPOINTS.uat;
    this.tokenCache = new TTLCache<string, string>(DEFAULT_TOKEN_TTL);

    // Setup X.509 certificate support if certificates are provided
    if (config.certificates) {
      this.setupX509Certificates();
    }
  }

  /**
   * Setup X.509 certificate authentication
   */
  private setupX509Certificates(): void {
    try {
      if (!this.config.certificates) {
        throw DmvicError.invalidConfig(
          "Certificates configuration is required",
        );
      }

      const { certPath, keyPath, caPath } = this.config.certificates;

      // Read certificate files
      const cert = readFileSync(certPath, "utf8");
      const key = readFileSync(keyPath, "utf8");

      const agentOptions: any = {
        cert,
        key,
        rejectUnauthorized: !this.config.insecureSkipVerify,
      };

      // Add CA certificate if provided
      if (caPath) {
        const ca = readFileSync(caPath, "utf8");
        agentOptions.ca = ca;
      }

      this.httpsAgent = new HttpsAgent(agentOptions);

      if (this.config.debug) {
        console.log("[DMVIC] X.509 certificates loaded successfully");
      }
    } catch (error) {
      throw DmvicError.invalidConfig(
        `Failed to load X.509 certificates: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Parse DMVIC API error messages to standardized error codes
   */
  private parseDmvicError(errorMsg: string): string {
    switch (errorMsg) {
      case "Input json format is Incorrect":
        return DMVIC_ERROR_CODES.INVALID_JSON;
      case "Unknown Error":
        return DMVIC_ERROR_CODES.UNKNOWN_ERROR;
      case "Mandatory field is missing":
        return DMVIC_ERROR_CODES.MANDATORY_FIELD;
      case "Input not valid":
        return DMVIC_ERROR_CODES.INVALID_INPUT;
      case "Double Insurance":
        return DMVIC_ERROR_CODES.DOUBLE_INSURANCE;
      case "No sufficient Inventory":
        return DMVIC_ERROR_CODES.INSUFFICIENT_STOCK;
      case "Data Validation Error":
        return DMVIC_ERROR_CODES.DATA_VALIDATION;
      default:
        if (errorMsg.length >= 5 && errorMsg.startsWith("ER")) {
          return errorMsg.substring(0, 5);
        }
        return "";
    }
  }

  /**
   * Debug logging utility
   */
  private debugLog(message: string, ...args: any[]): void {
    if (this.config.debug) {
      console.log(`[DMVIC DEBUG] ${message}`, ...args);
    }
  }

  /**
   * Makes HTTP requests using native fetch only
   * X.509 certificate support is handled through the agent option
   * ClientID is sent as header
   */
  private async makeRequest<T>(
    endpoint: string,
    options: {
      method?: "GET" | "POST" | "PUT" | "DELETE";
      body?: any;
      headers?: Record<string, string>;
      requiresAuth?: boolean;
    } & AxiosRequestConfig = {},
  ): Promise<T> {
    const {
      method = "GET",
      body,
      headers = {},
      requiresAuth = false,
    } = options;

    try {
      // Add ClientID header
      headers["ClientID"] = this.config.clientId;

      if (requiresAuth) {
        const token = await this.ensureValidToken();
        headers.Authorization = `Bearer ${token}`;
      }

      const url = `${this.baseURL}${endpoint}`;

      this.debugLog(`Making ${method} request to: ${url}`);
      if (body) this.debugLog("Request body:", JSON.stringify(body, null, 2));

      // Axios config
      const axiosConfig: AxiosRequestConfig = {
        url,
        method,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...headers,
          ...options.headers,
        },
        timeout: this.config.timeout,
        data: body,
        ...options,
      };

      // Add HTTPS agent for X.509 certs if available
      if (this.httpsAgent) {
        axiosConfig.httpsAgent = this.httpsAgent;
      }

      const response = await axios.request<T>(axiosConfig);

      this.debugLog("Response received:", response.data);
      return response.data;
    } catch (error: any) {
      if (error.response instanceof DmvicError) {
        throw error;
      }
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const statusText = error.response?.statusText;
        const errorBody = error.response?.data;

        this.debugLog("response.Error:", {
          status,
          statusText,
          body: errorBody,
        });

        if (error.code === "ECONNABORTED") {
          throw DmvicError.networkError(
            `Request timeout after ${this.config.timeout}ms`,
          );
        }

        throw DmvicError.apiError(
          `API error: ${status} ${statusText}`,
          status,
          errorBody,
        );
      }

      this.debugLog("Unexpected error:", error);
      throw DmvicError.networkError(
        `Request failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  private async ensureValidToken(): Promise<string> {
    const cached = this.tokenCache.get("dmvictoken");
    if (cached) {
      this.debugLog("Using cached token");
      return cached;
    }

    this.debugLog("Token not found or expired, refreshing...");
    await this.login();
    const token = this.tokenCache.get("dmvictoken");
    if (!token) {
      throw DmvicError.authenticationError("Failed to obtain valid token");
    }

    return token;
  }

  async login(): Promise<string> {
    try {
      // ClientID is now sent as header, not in body (critical fix)
      const response = await this.makeRequest<LoginResponse>(
        API_ENDPOINTS.LOGIN,
        {
          method: "POST",
          body: {
            username: this.config.credentials.username,
            password: this.config.credentials.password,
          },
        },
      );

      if (!response.token) {
        if (response.code) {
          throw DmvicError.apiError(response.message, response.code);
        }
        throw DmvicError.authenticationError("No token in login response");
      }

      // Calculate token expiry duration
      const duration = this.calculateTokenDuration(response.expires);
      this.tokenCache.set("dmvictoken", response.token, duration);
      return response.token;

      this.debugLog("Login successful, token expires in:", duration);
    } catch (error) {
      if (error instanceof DmvicError) {
        throw error;
      }
      throw DmvicError.authenticationError(
        `Login failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Calculate token duration to expiry
   */
  private calculateTokenDuration(expiresString: string): number {
    try {
      const expiresDate = new Date(expiresString);
      const now = new Date();
      const duration = expiresDate.getTime() - now.getTime();
      return Math.max(duration, 0);
    } catch (error) {
      this.debugLog("Error calculating token duration, using default TTL");
      return DEFAULT_TOKEN_TTL;
    }
  }

  async getCertificate(
    certificateNumber: string,
  ): Promise<CertificateResponse> {
    if (!certificateNumber?.trim()) {
      throw DmvicError.invalidInput("Certificate number is required");
    }

    // Use proper endpoint structure
    const endpoint = `${API_ENDPOINTS.GET_CERTIFICATE}`;

    const response = await this.makeRequest<CertificateResponse>(endpoint, {
      requiresAuth: true,
      method: "POST",
      body: {
        CertificateNumber: certificateNumber,
      },
    });

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Certificate retrieval failed",
        ERROR_CODES.GET_CERTIFICATE,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async downloadCertificate(certificateNumber: string, filePath: string) {
    const response = await this.getCertificate(certificateNumber);
    let fileName = `${filePath}${certificateNumber}.pdf`;
    const dir = path.dirname(filePath);
    mkdirSync(dir, { recursive: true });

    const downloadRes = await axios.get(response.callbackObj.URL, {
      responseType: "stream",
    });
    const writer = createWriteStream(fileName);
    downloadRes.data.pipe(writer);
    return new Promise<void>((resolve, reject) => {
      writer.on("finish", () => {
        this.debugLog(`Certificate saved to: ${fileName}`);
        resolve();
      });
      writer.on("error", (err) => {
        reject(
          DmvicError.networkError(`Failed to save certificate: ${err.message}`),
        );
      });
    });
  }

  async cancelCertificate(
    certificateNumber: string,
    reasonID: number,
  ): Promise<CancellationResponse> {
    if (!certificateNumber?.trim()) {
      throw DmvicError.invalidInput("Certificate number is required");
    }
    if (!Number.isInteger(reasonID) || reasonID < 1) {
      throw DmvicError.invalidInput("Reason ID must be a positive integer");
    }

    const response = await this.makeRequest<CancellationResponse>(
      API_ENDPOINTS.CANCEL_CERTIFICATE,
      {
        method: "POST",
        body: {
          CertificateNumber: certificateNumber,
          CancelReasonID: reasonID,
        },
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Certificate cancellation failed",
        ERROR_CODES.CANCEL_CERTIFICATE,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async validateInsurance(
    req: InsuranceValidationRequest,
  ): Promise<InsuranceValidationResponse> {
    if (!req.vehicleRegistrationnumber?.trim()) {
      throw DmvicError.invalidInput("Vehicle registration number is required");
    }

    const response = await this.makeRequest<InsuranceValidationResponse>(
      API_ENDPOINTS.VALIDATE_INSURANCE,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Insurance validation failed",
        ERROR_CODES.VALIDATE_INSURANCE,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async validateDoubleInsurance(
    req: DoubleInsuranceRequest,
  ): Promise<DoubleInsuranceResponse> {
    if (!req.vehicleregistrationnumber?.trim()) {
      throw DmvicError.invalidInput("Vehicle registration number is required");
    }

    const response = await this.makeRequest<DoubleInsuranceResponse>(
      API_ENDPOINTS.VALIDATE_DOUBLE_INSURANCE,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Double insurance validation failed",
        ERROR_CODES.VALIDATE_DOUBLE_INSURANCE,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async issueTypeACertificate(
    req: TypeAIssuanceRequest,
  ): Promise<InsuranceResponse> {
    validateTypeARequest(req);

    const response = await this.makeRequest<InsuranceResponse>(
      API_ENDPOINTS.ISSUANCE_TYPE_A,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Type A certificate issuance failed",
        ERROR_CODES.ISSUANCE_TYPE_A,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async issueTypeBCertificate(
    req: TypeBIssuanceRequest,
  ): Promise<InsuranceResponse> {
    validateTypeBRequest(req);

    const response = await this.makeRequest<InsuranceResponse>(
      API_ENDPOINTS.ISSUANCE_TYPE_B,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Type B certificate issuance failed",
        ERROR_CODES.ISSUANCE_TYPE_B,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async issueTypeCCertificate(
    req: TypeCIssuanceRequest,
  ): Promise<InsuranceResponse> {
    validateTypeCRequest(req);

    const response = await this.makeRequest<InsuranceResponse>(
      API_ENDPOINTS.ISSUANCE_TYPE_C,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );
    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Type C certificate issuance failed",
        ERROR_CODES.ISSUANCE_TYPE_C,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async issueTypeDCertificate(
    req: TypeDIssuanceRequest,
  ): Promise<InsuranceResponse> {
    validateTypeDRequest(req);

    const response = await this.makeRequest<InsuranceResponse>(
      API_ENDPOINTS.ISSUANCE_TYPE_D,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Type D certificate issuance failed",
        ERROR_CODES.ISSUANCE_TYPE_D,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async confirmCertificateIssuance(
    req: ConfirmationRequest,
  ): Promise<InsuranceResponse> {
    if (!req.certificateNumber?.trim()) {
      throw DmvicError.invalidInput(
        "Certificate number is required for confirmation",
      );
    }

    const response = await this.makeRequest<InsuranceResponse>(
      API_ENDPOINTS.CONFIRM_CERTIFICATE_ISSUANCE,
      {
        method: "POST",
        body: req,
        requiresAuth: true,
      },
    );

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Certificate confirmation failed",
        ERROR_CODES.CONFIRM_ISSUANCE,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  async getMemberCompanyStock(memberCompanyID: number): Promise<StockResponse> {
    if (!Number.isInteger(memberCompanyID) || memberCompanyID < 1) {
      throw DmvicError.invalidInput(
        "Member company ID must be a positive integer",
      );
    }

    // Use proper endpoint structure
    const endpoint = `${API_ENDPOINTS.MEMBER_COMPANY_STOCK}?MemberCompanyId=${memberCompanyID}`;

    const response = await this.makeRequest<StockResponse>(endpoint, {
      requiresAuth: true,
    });

    // Handle DMVIC API errors
    if (!response.success && response.Error && response.Error.length > 0) {
      const dmvicCode = this.parseDmvicError(response.Error[0].errorText || "");
      throw DmvicError.apiError(
        response.Error[0].errorText || "Member company stock retrieval failed",
        ERROR_CODES.MEMBER_COMPANY_STOCK,
        {
          dmvicErrorCode: response.Error[0].errorCode || dmvicCode,
          originalError: response.Error[0],
        },
      );
    }

    return response;
  }

  /**
   * Get current authentication token
   */
  getToken(): string {
    const token = this.tokenCache.get("dmvictoken");
    if (!token) {
      this.debugLog("Error getting token from storage");
      return "";
    }
    return token;
  }

  /**
   * Check if current token is valid and not expired
   */
  isTokenValid(): boolean {
    return this.tokenCache.has("dmvictoken");
  }
}
