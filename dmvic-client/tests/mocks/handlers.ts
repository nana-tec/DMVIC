/**
 * MSW request handlers for DMVIC API
 */

import { http, HttpResponse } from "msw";
import { ENDPOINTS, API_ENDPOINTS } from "../../src/constants";

const baseUrl = ENDPOINTS.uat;

export const handlers = [
  // Login endpoint
  http.post(`${baseUrl}${API_ENDPOINTS.LOGIN}`, async ({ request }) => {
    const body = (await request.json()) as any;
    const clientId = request.headers.get("ClientID");

    if (!clientId) {
      return HttpResponse.json(
        {
          error: [
            { errorCode: "ER003", errorText: "Mandatory field is missing" },
          ],
        },
        { status: 400 },
      );
    }

    return HttpResponse.json(
      { error: [{ errorCode: "ER004", errorText: "Input not valid" }] },
      { status: 401 },
    );
  }),

  // Get Certificate endpoint
  http.get(`${baseUrl}${API_ENDPOINTS.GET_CERTIFICATE}`, ({ request }) => {
    const url = new URL(request.url);
    const certificateNumber = url.searchParams.get("CertificateNumber");
    const authHeader = request.headers.get("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json(
        { error: [{ errorCode: "ER003", errorText: "Unauthorized" }] },
        { status: 401 },
      );
    }

    if (!certificateNumber) {
      return HttpResponse.json({
        success: false,
        error: [
          { errorCode: "ER003", errorText: "Mandatory field is missing" },
        ],
        apiRequestNumber: "REQ123",
        inputs: { CertificateNumber: "" },
        callbackObj: { URL: "http://callback.example.com" },
      });
    }

    if (certificateNumber === "CERT123") {
      return HttpResponse.json({
        success: true,
        error: [],
        apiRequestNumber: "REQ123",
        inputs: { CertificateNumber: certificateNumber },
        callbackObj: { URL: "http://callback.example.com" },
      });
    }

    return HttpResponse.json({
      success: false,
      error: [{ errorCode: "ER004", errorText: "Certificate not found" }],
      apiRequestNumber: "REQ123",
      inputs: { CertificateNumber: certificateNumber },
      callbackObj: { URL: "http://callback.example.com" },
    });
  }),

  // Cancel Certificate endpoint
  http.post(
    `${baseUrl}${API_ENDPOINTS.CANCEL_CERTIFICATE}`,
    async ({ request }) => {
      const body = (await request.json()) as any;
      const authHeader = request.headers.get("Authorization");

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return HttpResponse.json(
          { error: [{ errorCode: "ER003", errorText: "Unauthorized" }] },
          { status: 401 },
        );
      }

      if (!body.CertificateNumber || !body.CancelReasonID) {
        return HttpResponse.json({
          success: false,
          error: [
            { errorCode: "ER003", errorText: "Mandatory field is missing" },
          ],
          apiRequestNumber: "REQ124",
          Inputs: body,
          callbackObj: { TransactionReferenceNumber: "" },
        });
      }

      return HttpResponse.json({
        success: true,
        error: [],
        apiRequestNumber: "REQ124",
        Inputs: body,
        callbackObj: { TransactionReferenceNumber: "TXN12345" },
      });
    },
  ),

  // Validate Insurance endpoint
  http.post(
    `${baseUrl}${API_ENDPOINTS.VALIDATE_INSURANCE}`,
    async ({ request }) => {
      const body = (await request.json()) as any;
      const authHeader = request.headers.get("Authorization");

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return HttpResponse.json(
          { error: [{ errorCode: "ER003", errorText: "Unauthorized" }] },
          { status: 401 },
        );
      }

      if (!body.vehicleRegistrationnumber) {
        return HttpResponse.json({
          success: false,
          error: [
            { errorCode: "ER003", errorText: "Mandatory field is missing" },
          ],
          apiRequestNumber: "REQ125",
          inputs: body,
          callbackObj: { validateInsurance: {} },
        });
      }

      return HttpResponse.json({
        success: true,
        error: [],
        apiRequestNumber: "REQ125",
        inputs: body,
        callbackObj: {
          validateInsurance: {
            CertificateNumber: "CERT456",
            InsurancePolicyNumber: "POL789",
            ValidFrom: "2024-01-01",
            ValidTill: "2024-12-31",
            Registrationnumber: body.vehicleRegistrationnumber,
            InsuredBy: "Test Insurance Co",
            Chassisnumber: body.Chassisnumber,
            sInsuredName: "Test Insured",
            Intermediary: "Test Intermediary",
            IntermediaryIRA: "IRA123",
            CertificateStatus: "Active",
          },
        },
      });
    },
  ),

  // Type A Certificate Issuance endpoint
  http.post(
    `${baseUrl}${API_ENDPOINTS.ISSUANCE_TYPE_A}`,
    async ({ request }) => {
      const body = (await request.json()) as any;
      const authHeader = request.headers.get("Authorization");

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return HttpResponse.json(
          { error: [{ errorCode: "ER003", errorText: "Unauthorized" }] },
          { status: 401 },
        );
      }

      if (!body.MemberCompanyID || !body.Policyholder) {
        return HttpResponse.json({
          success: false,
          error: [
            { errorCode: "ER003", errorText: "Mandatory field is missing" },
          ],
          apiRequestNumber: "REQ126",
          Inputs: body,
          callbackObj: { issueCertificate: {} },
        });
      }

      return HttpResponse.json({
        success: true,
        error: [],
        apiRequestNumber: "REQ126",
        Inputs: body,
        callbackObj: {
          issueCertificate: {
            TransactionNumber: "TXN67890",
            ActualCertificateNumber: "CERT789",
            Email: body.Email || "test@example.com",
          },
        },
      });
    },
  ),

  // Member Company Stock endpoint
  http.get(`${baseUrl}${API_ENDPOINTS.MEMBER_COMPANY_STOCK}`, ({ request }) => {
    const url = new URL(request.url);
    const memberCompanyId = url.searchParams.get("MemberCompanyId");
    const authHeader = request.headers.get("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return HttpResponse.json(
        { error: [{ errorCode: "ER003", errorText: "Unauthorized" }] },
        { status: 401 },
      );
    }

    if (!memberCompanyId) {
      return HttpResponse.json({
        success: false,
        error: [
          { errorCode: "ER003", errorText: "Mandatory field is missing" },
        ],
        apiRequestNumber: "REQ127",
      });
    }

    return HttpResponse.json({
      success: true,
      error: [],
      apiRequestNumber: "REQ127",
    });
  }),

  // Network error simulation
  http.get(`${baseUrl}/network-error`, () => {
    return HttpResponse.error();
  }),

  // Timeout simulation
  http.get(`${baseUrl}/timeout`, () => {
    return new Promise(() => {
      // Never resolves, simulating timeout
    });
  }),
];
