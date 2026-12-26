import useDashboardTab from "../components/useDashboardTab";
import DashSidebar from "../components/DashSidebar";
import DashProfile from "../components/DashProfile";
import DashListings from "../components/DashListings";
import DashUsers from "../components/DashUsers";
import DashContact from "../components/DashContact";
import DashPosts from "../components/DashPosts";

export default function Dashboard() {
  const tab = useDashboardTab();

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <div className="md:w-56 shrink-0 bg-slate-300">
        <DashSidebar />
      </div>
      {tab === "profile" && <DashProfile />}
      {tab === "listings" && <DashListings />}
      {tab === "posts" && <DashPosts />}
      {tab === "users" && <DashUsers />}
      {tab === "contactdetails" && <DashContact />}
    </div>
  );
}
