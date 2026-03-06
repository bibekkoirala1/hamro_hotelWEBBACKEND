const request = require("supertest");
const chai = require("chai");
const server = require("../server");
const { expect } = chai;

describe("Booking Management", () => {
  let userToken;
  let bookingId;
  let venueId;

  before(async () => {
    const userRes = await request(server).post("/api/users/login").send({
      email: "bibek@gmail.com",
      password: "prabin",
    });

    console.log("Login Status:", userRes.status);
    console.log("Login Response:", userRes.body);

    expect(userRes.status).to.equal(200);
    userToken = userRes.body.token;
    expect(userToken).to.exist;

    const venueRes = await request(server).get("/api/venues");
    expect(venueRes.status).to.equal(200);
    expect(venueRes.body).to.be.an("array");

    const bookingRes = await request(server)
      .get("/api/bookings/my-bookings")
      .set("Authorization", `Bearer ${userToken}`);

    expect(bookingRes.status).to.equal(200);
    expect(bookingRes.body).to.be.an("array");

    const bookedVenueIds = bookingRes.body.map((booking) =>
      booking.venue?._id?.toString(),
    );

    const availableVenue = venueRes.body.find(
      (venue) => !bookedVenueIds.includes(venue._id.toString()),
    );

    venueId = availableVenue ? availableVenue._id : null;
    console.log("Selected Unbooked Venue ID:", venueId);
  });

  it("should create a booking", async () => {
    if (!venueId) {
      console.error("No unbooked venue available. Skipping test.");
      return;
    }

    const res = await request(server)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ venueId });

    console.log("Booking Creation Response:", res.body);

    expect(res.status).to.equal(201);
    expect(res.body).to.have.property("booking");

    bookingId = res.body.booking._id;
    console.log("Created Booking ID:", bookingId);
  });

  it("should fetch user's bookings", async () => {
    const res = await request(server)
      .get("/api/bookings/my-bookings")
      .set("Authorization", `Bearer ${userToken}`);

    console.log("My Bookings Response:", res.body);

    expect(res.status).to.equal(200);
    expect(res.body).to.be.an("array");
  });

  it("should cancel a booking", async () => {
    if (!bookingId) {
      console.error("No booking found to cancel. Skipping test.");
      return;
    }

    const res = await request(server)
      .put(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    console.log("Cancel Booking Response:", res.body);

    expect(res.status).to.equal(200);
    expect(res.body.message).to.equal(
      "Booking successfully canceled and removed.",
    );
  });
});
