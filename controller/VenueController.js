const Venue = require("../model/Venue");

// Create a new venue (Admin only)
exports.createVenue = async (req, res) => {
  try {
    const { name, location, capacity, price, description, available } =
      req.body;

    // Ensure required fields are provided
    if (!name || !location || !capacity || !price || !description) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // ✅ Convert available string -> boolean (FormData sends string)
    const isAvailable =
      available === undefined
        ? true
        : String(available).toLowerCase() === "true";

    // ✅ Safe files handling (avoid crash when no images uploaded)
    const images =
      req.files && req.files.length > 0
        ? req.files.map((file) => `/uploads/${file.filename}`)
        : [];

    const venue = new Venue({
      name,
      location,
      capacity: Number(capacity),
      price: Number(price),
      description,
      images,
      available: isAvailable,
    });

    await venue.save();

    return res
      .status(201)
      .json({ message: "Venue created successfully", venue });
  } catch (error) {
    console.error("CREATE VENUE ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Get all venues (Public)
exports.getAllVenues = async (req, res) => {
  try {
    const venues = await Venue.find();
    return res.json(venues);
  } catch (error) {
    console.error("GET ALL VENUES ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Get venue by ID (Public)
exports.getVenueById = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id);
    if (!venue) return res.status(404).json({ error: "Venue not found" });

    return res.json(venue);
  } catch (error) {
    console.error("GET VENUE BY ID ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Update venue (Admin only)
exports.updateVenue = async (req, res) => {
  try {
    let updatedData = { ...req.body };

    // ✅ Convert available string -> boolean if present
    if (updatedData.available !== undefined) {
      updatedData.available =
        String(updatedData.available).toLowerCase() === "true";
    }

    // ✅ Convert numeric fields if present
    if (updatedData.capacity !== undefined)
      updatedData.capacity = Number(updatedData.capacity);
    if (updatedData.price !== undefined)
      updatedData.price = Number(updatedData.price);

    // ✅ If new images are uploaded, update images
    if (req.files && req.files.length > 0) {
      updatedData.images = req.files.map((file) => `/uploads/${file.filename}`);
    } else {
      // ✅ If editing without uploading new images, keep old images
      // Frontend can send existingImages as JSON string
      if (updatedData.existingImages) {
        try {
          updatedData.images = JSON.parse(updatedData.existingImages);
        } catch (e) {
          // ignore parse error
        }
        delete updatedData.existingImages;
      }
    }

    const updatedVenue = await Venue.findByIdAndUpdate(
      req.params.id,
      updatedData,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedVenue)
      return res.status(404).json({ error: "Venue not found" });

    return res.json({ message: "Venue updated successfully", updatedVenue });
  } catch (error) {
    console.error("UPDATE VENUE ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Delete venue (Admin only)
exports.deleteVenue = async (req, res) => {
  try {
    const deletedVenue = await Venue.findByIdAndDelete(req.params.id);
    if (!deletedVenue)
      return res.status(404).json({ error: "Venue not found" });

    return res.json({ message: "Venue deleted successfully" });
  } catch (error) {
    console.error("DELETE VENUE ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};
