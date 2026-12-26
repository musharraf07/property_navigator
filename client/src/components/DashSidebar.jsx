import { Sidebar } from "flowbite-react";
import { FaPhoneAlt } from "react-icons/fa";
import { FaSignOutAlt } from "react-icons/fa";
import {
  HiUser,
  HiDocumentText,
  HiOutlineUserGroup,
} from "react-icons/hi";

import {
  signOutUserFailure,
  signOutUserSuccess,
  signOutUserStart,
} from "../redux/user/userSlice";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";

import useDashboardTab from "./useDashboardTab";

export default function DashSidebar() {
  const tab = useDashboardTab();
  const { currentUser } = useSelector((state) => state.user);
  const dispatch = useDispatch();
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
    // window.localStorage.clear();
    // window.location.href = "./sign-in";
  };

  return (
    <Sidebar className="w-full md:w-56 mx-auto">
      <Sidebar.Items>
        <Sidebar.ItemGroup className="flex flex-col gap-1">
          <Link to="/dashboard?tab=profile">
            <Sidebar.Item
              as="div"
              active={tab === "profile"}
              icon={HiUser}
              label={currentUser.isAdmin ? "Admin" : "User"}
              className={`text-slate-600  font-semibold ${
                tab === "profile" ? "bg-gray-700 text-white hover:bg-gray-700" : ""
              }`}
            >
              Profile
            </Sidebar.Item>
          </Link>
          {currentUser.isAdmin && (
            <Link to="/dashboard?tab=listings">
              <Sidebar.Item
                active={tab === "listings"}
                icon={HiDocumentText}
                as="div"
                className={`text-black font-semibold ${
                  tab === "listings" ? "bg-gray-700 text-white hover:bg-gray-700" : ""
                }`}
              >
                Property Listings
              </Sidebar.Item>
            </Link>
          )}
          {currentUser.isAdmin && (
            <Link to="/dashboard?tab=posts">
              <Sidebar.Item
                active={tab === "posts"}
                icon={HiDocumentText}
                as="div"
                className={`text-black font-semibold ${
                  tab === "posts" ? "bg-gray-700 text-white hover:bg-gray-700" : ""
                }`}
              >
                Posts
              </Sidebar.Item>
            </Link>
          )}
          {currentUser.isAdmin && (
            <Link to="/dashboard?tab=users">
              <Sidebar.Item
                active={tab === "users"}
                icon={HiOutlineUserGroup}
                as="div"
                className={`text-black font-semibold ${
                  tab === "users" ? "bg-gray-700 text-white hover:bg-gray-700" : ""
                }`}
              >
                Users
              </Sidebar.Item>
            </Link>
          )}
          {currentUser.isAdmin && (
            <Link to="/dashboard?tab=contactdetails">
              <Sidebar.Item
                active={tab === "contactdetails"}
                icon={FaPhoneAlt} // Changed icon to FaPhoneAlt
                as="div"
                className={`text-black font-semibold ${
                  tab === "contactdetails" ? "bg-gray-700 text-white hover:bg-gray-700" : ""
                }`}
              >
                Contact Details
              </Sidebar.Item>
            </Link>
          )}

          <Sidebar.Item
            icon={FaSignOutAlt} // Changed icon to FaSignOutAlt
            className="cursor-pointer text-black font-semibold"
            onClick={handleSignOut}
          >
            Sign Out
          </Sidebar.Item>
        </Sidebar.ItemGroup>
      </Sidebar.Items>
    </Sidebar>
  );
}
