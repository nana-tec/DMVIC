/**
 * DMVIC Client Tests
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { DmvicClient } from "../src/client";
import { DmvicError } from "../src/errors";
import { COVER_TYPES, CERTIFICATE_TYPES } from "../src/constants";
import type { DmvicConfig, TypeAIssuanceRequest } from "../src/types";

// Mock filesystem operations for certificate tests
// vi.mock("fs", () => ({
//   readFileSync: vi.fn((path: string) => {
//     if (path.includes("cert.pem")) return "mock-cert-content";
//     if (path.includes("key.pem")) return "mock-key-content";
//     if (path.includes("ca.pem")) return "mock-ca-content";
//     throw new Error("File not found");
//   }),
// }));

describe("DmvicClient", () => {
  let client: DmvicClient;
  let config: DmvicConfig;

  beforeEach(() => {
    config = {
      environment: "development",
      baseURL: "https://uat-api.dmvic.com/api",
      credentials: {
        username: "",
        password: "",
      },
      clientId: "",
      timeout: 5000,
      debug: false,
      certificates: {
        certPath: "/home/kemboielvis/Downloads/client.crt",
        keyPath: "/home/kemboielvis/Downloads/client.key",
        caPath: "/home/kemboielvis/Downloads/client.key",
      },
    };
    client = new DmvicClient(config);
  });

  describe("Constructor", () => {
    it("should create client with valid config", () => {
      expect(client).toBeInstanceOf(DmvicClient);
      expect(client.getToken()).toBe("");
      expect(client.isTokenValid()).toBe(false);
    });

    it("should handle X.509 certificate configuration", () => {
      const certConfig: DmvicConfig = {
        ...config,
        certificates: {
          certPath: "/home/kemboielvis/Downloads/client.crt",
          keyPath: "/home/kemboielvis/Downloads/client.key",
          caPath: "/home/kemboielvis/Downloads/client.key",
        },
      };

      expect(() => new DmvicClient(certConfig)).not.toThrow();
    });

    it("should throw error for invalid certificate paths", () => {
      const certConfig: DmvicConfig = {
        ...config,
        certificates: {
          certPath: "/invalid/cert.pem",
          keyPath: "/invalid/key.pem",
        },
      };

      expect(() => new DmvicClient(certConfig)).toThrow(DmvicError);
    });
  });

  describe("Authentication", () => {
    it("should login successfully with valid credentials", async () => {
      await client.login();
      expect(client.isTokenValid()).toBe(true);
      expect(client.getToken()).toBeTruthy();
    });

    it("should throw authentication error with invalid credentials", async () => {
      const invalidClient = new DmvicClient({
        ...config,
        credentials: {
          username: "invalid_user",
          password: "invalid_password",
        },
      });

      await expect(invalidClient.login()).rejects.toThrow(DmvicError);
    });

    it("should auto-refresh token when expired", async () => {
      // First login
      await client.login();
      expect(client.isTokenValid()).toBe(true);

      // Manually clear token to simulate expiry
      client["tokenCache"].clear();
      expect(client.isTokenValid()).toBe(false);

      // Should auto-refresh on next API call
      await expect(client.getCertificate("CERT123")).resolves.not.toThrow();
      expect(client.isTokenValid()).toBe(true);
    });
  });

  describe("Certificate Operations", () => {
    beforeEach(async () => {
      await client.login();
    });

    it("should get certificate successfully", async () => {
      const response = await client.getCertificate("CERT123");
      expect(response.success).toBe(true);
      expect(response.inputs.CertificateNumber).toBe("CERT123");
    });

    it("should throw error for empty certificate number", async () => {
      await expect(client.getCertificate("")).rejects.toThrow(DmvicError);
    });

    it("should handle certificate not found", async () => {
      await expect(client.getCertificate("INVALID")).rejects.toThrow(
        DmvicError,
      );
    });

    it("should cancel certificate successfully", async () => {
      const response = await client.cancelCertificate("CERT123", 8);
      expect(response.success).toBe(true);
      expect(response.callbackObj.TransactionReferenceNumber).toBeTruthy();
    });

    it("should validate cancellation parameters", async () => {
      await expect(client.cancelCertificate("", 8)).rejects.toThrow(DmvicError);
      await expect(client.cancelCertificate("CERT123", 0)).rejects.toThrow(
        DmvicError,
      );
      await expect(client.cancelCertificate("CERT123", -1)).rejects.toThrow(
        DmvicError,
      );
      await expect(client.cancelCertificate("CERT123", 1.5)).rejects.toThrow(
        DmvicError,
      );
    });
  });

  describe("Insurance Validation", () => {
    beforeEach(async () => {
      await client.login();
    });

    it("should validate insurance successfully", async () => {
      const request = {
        vehicleRegistrationnumber: "KAA123A",
        Chassisnumber: "CHASSIS123",
        certificateNumber: "CERT456",
      };

      const response = await client.validateInsurance(request);
      expect(response.success).toBe(true);
      expect(response.callbackObj.validateInsurance).toBeDefined();
    });

    it("should throw error for missing vehicle registration", async () => {
      const request = {
        vehicleRegistrationnumber: "",
        Chassisnumber: "CHASSIS123",
        certificateNumber: "CERT456",
      };

      await expect(client.validateInsurance(request)).rejects.toThrow(
        DmvicError,
      );
    });

    it("should validate double insurance", async () => {
      const request = {
        policystartdate: "2024-01-01",
        policyenddate: "2024-12-31",
        vehicleregistrationnumber: "KAA123A",
        chassisnumber: "CHASSIS123",
      };

      // This should not throw (API will return appropriate response)
      await expect(
        client.validateDoubleInsurance(request),
      ).resolves.not.toThrow();
    });
  });

  describe("Certificate Issuance", () => {
    beforeEach(async () => {
      await client.login();
    });

    it("should issue Type A certificate successfully", async () => {
      const request: TypeAIssuanceRequest = {
        MemberCompanyID: 1,
        TypeOfCertificate: CERTIFICATE_TYPES.TYPE_A_TAXI,
        Typeofcover: COVER_TYPES.COMPREHENSIVE,
        Policyholder: "John Doe",
        policynumber: "POL123",
        Commencingdate: "2024-01-01",
        Expiringdate: "2024-12-31",
        Registrationnumber: "KAA123A",
        Chassisnumber: "CHASSIS123",
        Phonenumber: "+254700000000",
        Bodytype: "Sedan",
        Vehiclemake: "Toyota",
        Vehiclemodel: "Corolla",
        Enginenumber: "ENG123",
        Email: "test@example.com",
        SumInsured: 1000000,
        InsuredPIN: "A123456789A",
        Licensedtocarry: 4,
      };

      const response = await client.issueTypeACertificate(request);
      expect(response.success).toBe(true);
      expect(
        response.callbackObj.issueCertificate.ActualCertificateNumber,
      ).toBeTruthy();
    });

    it("should validate Type A request parameters", async () => {
      const invalidRequest: TypeAIssuanceRequest = {
        MemberCompanyID: 0, // Invalid
        TypeOfCertificate: CERTIFICATE_TYPES.TYPE_A_TAXI,
        Typeofcover: COVER_TYPES.COMPREHENSIVE,
        Policyholder: "",
        policynumber: "POL123",
        Commencingdate: "2024-01-01",
        Expiringdate: "2024-12-31",
        Registrationnumber: "KAA123A",
        Chassisnumber: "CHASSIS123",
        Phonenumber: "+254700000000",
        Bodytype: "Sedan",
        Vehiclemake: "Toyota",
        Vehiclemodel: "Corolla",
        Enginenumber: "ENG123",
        Email: "test@example.com",
        SumInsured: 1000000,
        InsuredPIN: "A123456789A",
        Licensedtocarry: 4,
      };

      await expect(
        client.issueTypeACertificate(invalidRequest),
      ).rejects.toThrow(DmvicError);
    });

    it("should validate SumInsured for comprehensive cover", async () => {
      const request: TypeAIssuanceRequest = {
        MemberCompanyID: 1,
        TypeOfCertificate: CERTIFICATE_TYPES.TYPE_A_TAXI,
        Typeofcover: COVER_TYPES.COMPREHENSIVE,
        Policyholder: "John Doe",
        policynumber: "POL123",
        Commencingdate: "2024-01-01",
        Expiringdate: "2024-12-31",
        Registrationnumber: "KAA123A",
        Chassisnumber: "CHASSIS123",
        Phonenumber: "+254700000000",
        Bodytype: "Sedan",
        Vehiclemake: "Toyota",
        Vehiclemodel: "Corolla",
        Enginenumber: "ENG123",
        Email: "test@example.com",
        SumInsured: 0, // Invalid for comprehensive
        InsuredPIN: "A123456789A",
        Licensedtocarry: 4,
      };

      await expect(client.issueTypeACertificate(request)).rejects.toThrow(
        DmvicError,
      );
    });
  });

  describe("Member Company Stock", () => {
    beforeEach(async () => {
      await client.login();
    });

    it("should get member company stock successfully", async () => {
      const response = await client.getMemberCompanyStock(1);
      expect(response.success).toBe(true);
    });

    it("should validate member company ID", async () => {
      await expect(client.getMemberCompanyStock(0)).rejects.toThrow(DmvicError);
      await expect(client.getMemberCompanyStock(-1)).rejects.toThrow(
        DmvicError,
      );
      await expect(client.getMemberCompanyStock(1.5)).rejects.toThrow(
        DmvicError,
      );
    });
  });

  describe("Error Handling", () => {
    beforeEach(async () => {
      await client.login();
    });

    it("should handle network errors", async () => {
      const networkClient = new DmvicClient({
        ...config,
        baseURL: "https://uat-api.dmvic.com/api/network-error",
      });

      await networkClient.login().catch(() => {}); // Login might fail, that's ok for this test

      await expect(networkClient.getCertificate("CERT123")).rejects.toThrow(
        DmvicError,
      );
    });

    it("should handle timeout errors", async () => {
      const timeoutClient = new DmvicClient({
        ...config,
        baseURL: "https://uat-api.dmvic.com/api/timeout",
        timeout: 100, // Very short timeout
      });

      await expect(timeoutClient.login()).rejects.toThrow(DmvicError);
    });

    it("should parse DMVIC error codes correctly", async () => {
      // This will trigger a validation error from the mock server
      await expect(client.getCertificate("")).rejects.toThrow(DmvicError);
    });
  });

  describe("Token Management", () => {
    it("should handle token expiry calculation", async () => {
      await client.login();
      expect(client.isTokenValid()).toBe(true);

      // Token should be valid immediately after login
      const token = client.getToken();
      expect(token).toBeTruthy();
    });

    it("should handle missing token gracefully", () => {
      const newClient = new DmvicClient(config);
      expect(newClient.getToken()).toBe("");
      expect(newClient.isTokenValid()).toBe(false);
    });
  });

  describe("Configuration Edge Cases", () => {
    it("should use default timeout when not specified", () => {
      const configWithoutTimeout = {
        ...config,
        timeout: undefined,
      };
      delete configWithoutTimeout.timeout;

      const clientWithDefaults = new DmvicClient(configWithoutTimeout);
      expect(clientWithDefaults["config"].timeout).toBeDefined();
    });

    it("should handle production environment", () => {
      const prodConfig: DmvicConfig = {
        ...config,
        environment: "production",
      };

      const prodClient = new DmvicClient(prodConfig);
      expect(prodClient["baseURL"]).toContain("api.dmvic.com");
    });
  });
});
