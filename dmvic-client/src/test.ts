import axios from "axios";
import { DmvicClient } from "./client";
import fs from "fs";
import { X509Certificate } from "crypto";
import { Agent } from "https";
const client = new DmvicClient({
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
  },
});
const lgin = async () => {
  try {
    const t = await client.login();
    console.log(t);
    let cert = fs.readFileSync(
      "/home/kemboielvis/Downloads/client.crt",
      "utf8",
    );
    let key = fs.readFileSync("/home/kemboielvis/Downloads/client.key", "utf8");
    const httpsAgent = new Agent({
      cert, // client cert (X.509 PEM)
      key, // client private key
      rejectUnauthorized: true, // set to false ONLY if testing with self-signed cert
    });

    const res = await client.issueTypeCCertificate({
      MemberCompanyID: 43,
      Typeofcover: 100,
      Policyholder: "Kemboi Elvis",
      policynumber: "123456789",
      Commencingdate: "01/09/2025",
      Expiringdate: "01/01/2026",
      Registrationnumber: "KCB121P",
      Chassisnumber: "testtesttest",
      Phonenumber: "722790520",
      Bodytype: "Metalic",
      Vehiclemake: "boda",
      Enginenumber: "12345679",
      Email: "kemboielvis22@gmail.com",
      SumInsured: 100000,
      InsuredPIN: "P051419116Z",
      Vehiclemodel: "Test",
    });
    console.log(res);
    const r = await client.downloadCertificate("C27399044", "./downloads/");
    console.log(r);
  } catch (e) {
    console.log(e);
  }
};
lgin();
