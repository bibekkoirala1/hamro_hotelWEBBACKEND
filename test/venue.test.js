const chai = require("chai");
const request = require("supertest");
const server = require("../server");
const User = require("../model/User");

const { expect } = chai;

describe("Venue Management", () => {
  let adminToken;
  let venueId;

  const adminUser = {
    username: "adminuser",
    email: "admin@test.com",
    phone: "1111111111",
    password: "123456",
    role: "admin",
  };

  // ✅ Create admin + login
  before(async () => {
    // delete old admin if exists
    await User.deleteMany({ email: adminUser.email });

    // create admin
    await User.create(adminUser);

    // login admin
    const res = await request(server).post("/api/users/login").send({
      email: adminUser.email,
      password: adminUser.password,
    });

    console.log("LOGIN STATUS:", res.status);
    console.log("LOGIN RESPONSE:", res.body);

    adminToken = res.body.token;

    if (!adminToken) {
      throw new Error("Admin token not received!");
    }

    console.log("Admin Token:", adminToken);
  });

  // ✅ 1. Create Venue
  it("should create a new venue", async () => {
    const res = await request(server)
      .post("/api/venues")
      .set("Authorization", `Bearer ${adminToken}`)
      .field("name", "Grand Hall")
      .field("location", "NYC")
      .field("capacity", 500)
      .field("price", 1000)
      .field("description", "Luxury Venue")
      .attach("images", Buffer.from("dummy_image"), "image.jpg");

    console.log("Venue Creation Response:", res.body);

    expect(res.status).to.equal(201);

    venueId = res.body.venue._id;

    console.log("Created Venue ID:", venueId);
  });

  // ✅ 2. Get All Venues
  it("should fetch all venues", async () => {
    const res = await request(server).get("/api/venues");

    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array");
  });

  // ✅ 3. Get Venue by ID
  it("should get a single venue", async () => {
    const res = await request(server).get(`/api/venues/${venueId}`);

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property("name", "Grand Hall");
  });

  // ✅ 4. Delete Venue
  it("should delete the venue", async () => {
    const res = await request(server)
      .delete(`/api/venues/${venueId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).to.equal(200);
    expect(res.body.message).to.equal("Venue deleted successfully");
  });
});
