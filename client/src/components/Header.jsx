import { displayImage } from "../displayImage";
import { FaSearch } from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
export default function Header() {
  const { currentUser } = useSelector((state) => state.user);
  const [searchTerm, setSearchTerm] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const urlParams = new URLSearchParams(location.pathname === "/search" ? location.search : "");
    urlParams.set("searchTerm", searchTerm);
    const searchQuery = urlParams.toString();
    navigate(`/search?${searchQuery}`);
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    setSearchTerm(location.pathname === "/search" ? urlParams.get("searchTerm") || "" : "");
  }, [location.pathname, location.search]);

  return (
    <header className="bg-slate-200 shadow-md">
      <div className="flex flex-wrap justify-around items-center gap-2 max-w-7xl mx-auto p-2">
        <Link to="/">
          <h1 className="font-bold text-sm sm:text-xl flex flex-wrap  ">
            <span className="text-slate-500">Property </span>
            <span className="text-slate-700">navigator</span>
          </h1>
        </Link>
        <form
          onSubmit={handleSubmit}
          className="order-last w-full lg:order-none lg:w-auto bg-slate-100 p-2 rounded-lg flex items-center"
        >
          <input
            type="text"
            placeholder="Search..."
            className="bg-transparent min-w-0 flex-1 lg:w-64"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <button type="submit" aria-label="Search properties" className="ml-3">
            <FaSearch className="text-slate-600"></FaSearch>
          </button>
        </form>
        <nav className="flex flex-wrap items-center justify-center gap-3 text-sm sm:text-base sm:gap-4">
          {[
            ["/", "Home"],
            ["/about", "About"],
            ["/blogs", "Blogs"],
            ["/search", "Properties"],
            ["/contact", "Contact Us"],
          ].map(([to, label]) => (
            <Link key={to} to={to} className="text-slate-700 hover:underline">
              {label}
            </Link>
          ))}
          <Link to={currentUser ? "/dashboard?tab=profile" : "/sign-in"} className="flex items-center">
            {currentUser ? (
              <img className="rounded-full h-7 w-7 object-cover" src={displayImage(currentUser.avatar)} alt="profile" />
            ) : (
              <span className="bg-slate-700 text-white rounded-lg p-1">Signin/Register</span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
