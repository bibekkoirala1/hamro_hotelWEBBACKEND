const chai = require("chai");
const request = require("supertest");
const server = require("../server");

const { expect } = chai;

describe("Contact Requests", () => {
  let adminToken;
  let contactId;

  // ✅ Get Admin Token Before Tests Run
  before(async () => {
    const res = await request(server).post("/api/users/login").send({
      email: "bibek@gmail.com",
      password: "prabin",
    });

    console.log("LOGIN STATUS:", res.status);
    console.log("LOGIN RESPONSE:", res.body);

    // Extract token safely
    adminToken = res.body.token || res.body.accessToken || res.body.data?.token;

    if (!adminToken) {
      throw new Error(
        "Admin token not received! Check login route or credentials.",
      );
    }

    console.log("Admin Token:", adminToken);
  });

  // ✅ 1. Submit Contact Form
  it("should submit a contact request", async () => {
    const res = await request(server).post("/api/contact/submit").send({
      name: "John Doe",
      email: "johndoe@gmail.com",
      phone: "1234567890",
      message: "Hello, I need help!",
    });

    console.log("Contact Creation Response:", res.body);

    expect(res.status).to.equal(201);

    contactId = res.body.contact?._id;

    if (!contactId) {
      throw new Error("Contact ID not returned from API");
    }

    console.log("Saved Contact ID:", contactId);
  });

  // ✅ 2. Get All Contacts (Admin only)
  it("should fetch all contact requests", async () => {
    const res = await request(server)
      .get("/api/contact")
      .set("Authorization", `Bearer ${adminToken}`);

    console.log("Fetch Contacts Response:", res.body);

    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array");
  });

  // ✅ 3. Delete Contact (Admin only)
  it("should delete a contact request", async () => {
    if (!contactId) {
      console.error("contactId is undefined! Cannot proceed with delete test.");
      return;
    }

    const res = await request(server)
      .delete(`/api/contact/${contactId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    console.log("Delete Contact Response:", res.body);

    expect(res.status).to.equal(200);
    expect(res.body.message).to.equal("Contact request deleted successfully!");
  });
});
