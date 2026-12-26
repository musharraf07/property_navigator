import { displayImage } from "../displayImage";
import { useSelector } from "react-redux";
import { useRef, useState } from "react";
import useImageUpload from "../useImageUpload";

import { useDispatch } from "react-redux";
import {
  updateUserStart,
  updateUserSuccess,
  updateUserFailure,
  deleteUserFailure,
  deleteUserStart,
  deleteUserSuccess,
  signOutUserStart,
  signOutUserSuccess,
  signOutUserFailure,
} from "../redux/user/userSlice";
import { Link } from "react-router-dom";
export default function DashProfile() {
  const { currentUser, loading, error } = useSelector((state) => state.user);
  const currentPassword = useRef(null);
  const fileRef = useRef(null);
  const { upload, uploading, imageUploadError } = useImageUpload();
  const [formData, setFormData] = useState({});
  const [showListingsError, setShowListingsError] = useState(false);
  const [userListings, setUserListings] = useState(null);
  const dispatch = useDispatch();
  const [updateSuccess, setUpdateSuccess] = useState(false);

  const handleFileUpload = (event) => {
    setUpdateSuccess(false);
    const file = event.target.files[0];
    event.target.value = "";
    if (file) upload([file], (avatar) => {
      setFormData((previous) => ({ ...previous, avatar }));
    });
  };

  const handleChange = (e) => {
    setUpdateSuccess(false);
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setUpdateSuccess(false);
    try {
      dispatch(updateUserStart());
      const res = await fetch(`/api/user/update/${currentUser._id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...formData, currentPassword: currentPassword.current?.value }),
      });
      const data = await res.json();
      if (data.success === false) {
        dispatch(updateUserFailure(data.message));
        return;
      }

      dispatch(updateUserSuccess(data));
      setFormData({});
      if (form.elements.password) form.elements.password.value = "";
      if (currentPassword.current) currentPassword.current.value = "";
      setUpdateSuccess(true);
    } catch (error) {
      dispatch(updateUserFailure(error.message));
    }
  };

  const handleDeleteUser = async () => {
    if (!window.confirm("Permanently delete your account? This cannot be undone.")) return;
    try {
      dispatch(deleteUserStart());
      const proof = { currentPassword: currentPassword.current.value };
      const res = await fetch(`/api/user/delete/${currentUser._id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proof),
      });
      const data = await res.json();
      if (data.success === false) {
        dispatch(deleteUserFailure(data.message));
        return;
      }
      dispatch(deleteUserSuccess(data));
    } catch (error) {
      dispatch(deleteUserFailure(error.message));
    }
  };

  const handleSignOut = async () => {
    try {
      dispatch(signOutUserStart());
      const res = await fetch("/api/auth/signout", { method: "POST" });
      const data = await res.json();
      if (data.success === false) {
        dispatch(signOutUserFailure(data.message));
        return;
      }
      dispatch(signOutUserSuccess(data));
    } catch (error) {
      dispatch(signOutUserFailure(error.message));
    }
  };

  const handleShowListings = async () => {
    try {
      setShowListingsError(false);
      const res = await fetch(`/api/user/listings/${currentUser._id}`);
      const data = await res.json();
      if (data.success === false) {
        setShowListingsError(true);
        return;
      }

      setUserListings(data);
    } catch (error) {
      setShowListingsError(true);
    }
  };

  const handleListingDelete = async (listingId) => {
    if (!window.confirm("Permanently delete this listing?")) return;
    setShowListingsError(false);
    try {
      const res = await fetch(`/api/listing/delete/${listingId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success === false) {
        setShowListingsError(true);
        return;
      }

      setUserListings((prev) =>
        prev.filter((listing) => listing._id !== listingId)
      );
    } catch (error) {
      setShowListingsError(true);
    }
  };
  return (
    <div className="max-w-lg  w-full mx-auto p-3">
      <h1 className="text-3xl font-semibold text-center my-7">Profile</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input
          onChange={handleFileUpload}
          type="file"
          ref={fileRef}
          hidden
          disabled={uploading}
          accept="image/jpeg,image/png,image/webp"
        ></input>
        <img
          onClick={() => fileRef.current.click()}
          src={displayImage(formData.avatar || currentUser.avatar)}
          alt="profile"
          className="rounded-full h-24 w-24 object-cover cursor-pointer self-center mt-2"
        />
        <p className="text-sm self-center">
          {uploading ? "Uploading..." : imageUploadError ? (
            <span className="text-red-700">{imageUploadError}</span>
          ) : formData.avatar ? "Image uploaded. Click Update to save." : ""}
        </p>
        <input
          type="text"
          placeholder="username"
          className="border p-3 rounded-lg"
          id="username"
          required
          defaultValue={currentUser.username}
          onChange={handleChange}
        ></input>
        <input
          type="email"
          placeholder="email"
          className="border p-3 rounded-lg"
          id="email"
          required
          defaultValue={currentUser.email}
          onChange={handleChange}
        ></input>
        <input
          type="password"
          autoComplete="new-password"
          placeholder="New password (optional, 12+ characters)"
          className="border p-3 rounded-lg"
          id="password"
          minLength={12}
          onChange={handleChange}
        />
        <label className="text-sm">
          Current password required to change your email or password, or delete your account
          <input
            ref={currentPassword}
            type="password"
            autoComplete="current-password"
            placeholder="Current password"
            className="mt-1 w-full border p-3 rounded-lg"
            id="currentPassword"
          />
        </label>


        <button
          id="update-btn"
          disabled={loading || uploading}
          className="bg-slate-700 text-white rounded-lg p-3 uppercase hover:opacity-95 disabled:opacity-80"
        >
          {loading ? "Loading..." : "Update"}
        </button>

        <Link
          className="bg-green-700 p-3 text-white uppercase rounded-lg text-center hover:opacity-95"
          to={"/create-listing"}
        >
          Create listing
        </Link>

        {currentUser.isAdmin && (
        <Link
          className="bg-green-700 p-3 text-white uppercase rounded-lg text-center hover:opacity-95"
          to={"/create-post"}
        >
          Create a Post
        </Link>
        )}
      </form>

      <div className="flex justify-between mt-5">
        <span
          onClick={handleDeleteUser}
          className="text-red-700 cursor-pointer"
        >
          {" "}
          Delete account
        </span>
        <span
          id="signout-btn"
          onClick={handleSignOut}
          className="text-red-700 cursor-pointer"
        >
          Sign out
        </span>
      </div>
      <p className="text-red-700 mt-5">{error ? error : ""}</p>
      <p className="text-green-700 mt-5">
        {updateSuccess ? "User is updated successfully!" : ""}
      </p>
      <button
        id="show-lisitngs"
        className="text-green-700 w-full "
        onClick={handleShowListings}
      >
        Show Listings
      </button>

      <p className="text-red-700 mt-5">
        {showListingsError ? "Could not complete the listing request. Please try again." : ""}
      </p>

      {!showListingsError && userListings?.length === 0 && <p role="status">You have no listings yet.</p>}
      {userListings && userListings.length > 0 && (
        <div className="flex flex-col gap-4">
          <h1 className="text-center mt-7 text-2xl font-semibold">
            Your Listings
          </h1>
          {userListings.map((listing) => (
            <div
              key={listing._id}
              className="border rounded-lg p-3 flex justify-between items-center gap-4"
            >
              <Link to={`/listing/${listing._id}`}>
                <img
                  src={listing.imageUrls[0]}
                  alt="listing cover"
                  className="h-16 w-16 object-contain"
                />
              </Link>
              <Link
                className="text-slate-700 font-semibold  hover:underline truncate flex-1"
                to={`/listing/${listing._id}`}
              >
                <p>{listing.name}</p>
              </Link>

              <div className="flex flex-col item-center">
                <button
                  className="text-red-700 uppercase"
                  onClick={() => handleListingDelete(listing._id)}
                >
                  Delete
                </button>
                <Link to={`/update-listing/${listing._id}`}>
                  <button
                    className="text-green-700 uppercase"
                  >
                    Edit
                  </button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
