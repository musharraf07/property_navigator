import Contact from "../models/contact.model.js";
import Listing from "../models/listing.model.js";
import { errorHandler } from "../utils/error.js";

export const createListing = async (req, res, next) => {
  try {
    const listing = await Listing.create({ ...req.body, userRef: req.user.id });
    return res.status(201).json(listing);
  } catch (error) {
    next(error);
  }
};

export const deleteListing = async (req, res, next) => {
  try {
    const deleted = await Listing.findOneAndDelete({ _id: req.params.id, userRef: req.user.id });
    if (!deleted) throw errorHandler(404, "Listing unavailable.");
    res.status(200).json("Listing has been deleted!");
  } catch (error) {
    next(error);
  }
};

export const updateListing = async (req, res, next) => {
  try {
    const updatedListing = await Listing.findOneAndUpdate(
      { _id: req.params.id, userRef: req.user.id },
      { $set: { ...req.body, userRef: req.user.id } },
      { new: true }
    );
    if (!updatedListing) throw errorHandler(404, "Listing unavailable.");
    res.status(200).json(updatedListing);
  } catch (error) {
    next(error);
  }
};

// get lisitng by id
export const getListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return next(errorHandler(404, "Listing not found!"));
    }
    res.status(200).json(listing);
  } catch (error) {
    next(error);
  }
};

// get all listings
export const getListings = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 9;
    const startIndex = parseInt(req.query.startIndex) || 0;

    let offer = req.query.offer;
    if (offer === undefined || offer === "false") {
      offer = { $in: [false, true] };
    }

    let parking = req.query.parking;
    if (parking === undefined || parking === "false") {
      parking = { $in: [false, true] };
    }

    let furnished = req.query.furnished;
    if (furnished === undefined || furnished === "false") {
      furnished = { $in: [false, true] };
    }

    let type = req.query.type;
    if (type === undefined || type === "all") {
      type = { $in: ["sale", "rent"] };
    }

    const searchTerm = String(req.query.searchTerm || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const sort = req.query.sort || "createdAt";

    const order = req.query.order || "desc";

    const listings = await Listing.find({
      name: { $regex: searchTerm, $options: "i" },
      offer,
      parking,
      furnished,
      type,
    })
      .sort({
        [sort]: order,
        _id: order,
      })
      .limit(limit)
      .skip(startIndex);

    return res.status(200).json(listings);
  } catch (error) {
    next(error);
  }
};

// delete by admin
export const deleteListingByAdmin = async (req, res, next) => {
  try {
    await Listing.findByIdAndDelete(req.params.id);
    res.status(200).json("The Listing has been deleted");
  } catch (error) {
    next(error);
  }
};

export const getContacts = async (req, res, next) => {
  try {
    const contactDetail = await Contact.find();
    if (!contactDetail) {
      return res.status(200).json({ success: true, data: [] });
    }
    res.status(200).json({ success: true, data: contactDetail });
  } catch (error) {
    next(error);
  }
};

// delete by admin
export const deletecontactByAmin = async (req, res, next) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.status(200).json("The Contact has been deleted");
  } catch (error) {
    next(error);
  }
};




