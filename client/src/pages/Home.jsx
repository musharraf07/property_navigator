import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { MdHome } from "react-icons/md";
import "swiper/css/bundle";
import ListingItem from "../components/ListingItem";
import PostCard from "../components/PostCard";

function OfferSlide({ listing }) {
  const [index, setIndex] = useState(0);
  const photo = listing.imageUrls?.[index];

  return (
    <Link to={`/listing/${listing._id}`} className="block h-[500px]">
      {photo ? (
        <img
          key={photo}
          src={photo}
          alt={listing.name}
          onError={() => setIndex(index + 1)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-200 px-14 text-center text-slate-700">
          <MdHome className="text-6xl text-slate-500" aria-hidden="true" />
          <h2 className="text-2xl font-bold sm:text-4xl">{listing.name}</h2>
          <p>{listing.address}</p>
          <p className="text-sm text-slate-600">Photos unavailable</p>
          <span className="font-semibold text-blue-800 underline">View property</span>
        </div>
      )}
    </Link>
  );
}

export default function Home() {
  const [offerListings, setOfferListings] = useState([]);
  const [saleListings, setSaleListings] = useState([]);
  const [rentListings, setRentListings] = useState([]);
  const [posts, setPosts] = useState([]);
  useEffect(() => {
    const fetchOfferListings = async () => {
      try {
        const res = await fetch("/api/listing/get?offer=true&limit=4");
        const data = await res.json();
        setOfferListings(data);
        fetchRentListings();
      } catch (error) {
        console.log(error);
      }
    };

    const fetchRentListings = async () => {
      try {
        const res = await fetch("/api/listing/get?type=rent&limit=4");
        const data = await res.json();
        setRentListings(data);
        fetchSaleListings();
      } catch (error) {
        console.log(error);
      }
    };

    const fetchSaleListings = async () => {
      try {
        const res = await fetch("/api/listing/get?type=sale&limit=4");
        const data = await res.json();
        setSaleListings(data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchOfferListings();

    const fetchPosts = async () => {
      const res = await fetch("/api/post/getPosts");
      const data = await res.json();
      setPosts(data.posts);
    };
    fetchPosts();
  }, []);
  return (
    <div>
      {/* top */}
      <div className="flex flex-col gap-6 p-28 px-3 max-w-6xl mx-auto">
        <h1 className="text-slate-700 font-bold text-3xl lg:text-6xl">
          Find your next <span className="text-slate-500">perfect</span>
          <br />
          place with ease
        </h1>
        <div className="text-gray-400 text-xs sm:text-sm">
          Property Navigator is the best place to find your next perfect place
          to live.
          <br />
          We have a wide range of properties for you to choose from.
        </div>
        <Link
          to={"/search"}
          className="text-xs sm:text-sm text-blue-800 font-bold hover:underline"
        >
          Let's get started...
        </Link>
      </div>

      {offerListings.length > 0 && (
        <Swiper modules={[Navigation]} navigation={offerListings.length > 1}>
          {offerListings.map((listing) => (
            <SwiperSlide key={listing._id}>
              <OfferSlide listing={listing} />
            </SwiperSlide>
          ))}
        </Swiper>
      )}
      {/* listing results for offer, sale and rent */}

      <div className="max-w-6xl mx-auto p-3 flex flex-col gap-8 my-10">
        {offerListings && offerListings.length > 0 && (
          <div className="">
            <div className="my-3">
              <h2 className="text-4xl font-bold text-slate-600 text-center">
                Recent offers
              </h2>
              <Link
                className="text-sm text-blue-800 hover:underline"
                to={"/search?offer=true"}
              >
                Show more offers
              </Link>
            </div>
            <div className="flex flex-wrap gap-4">
              {offerListings.map((listing) => (
                <ListingItem listing={listing} key={listing._id} />
              ))}
            </div>
          </div>
        )}
        {rentListings && rentListings.length > 0 && (
          <div className="">
            <div className="my-3">
              <h2 className="text-4xl font-bold text-slate-600 text-center">
                Recent places for rent
              </h2>
              <Link
                className="text-sm text-blue-800 hover:underline"
                to={"/search?type=rent"}
              >
                Show more places for rent
              </Link>
            </div>
            <div className="flex flex-wrap gap-4">
              {rentListings.map((listing) => (
                <ListingItem listing={listing} key={listing._id} />
              ))}
            </div>
          </div>
        )}
        {saleListings && saleListings.length > 0 && (
          <div className="">
            <div className="my-3">
              <h2 className="text-4xl font-bold text-slate-600 text-center">
                Recent places for sale
              </h2>
              <Link
                className="text-sm text-blue-800 hover:underline"
                to={"/search?type=sale"}
              >
                Show more places for sale
              </Link>
            </div>
            <div className="flex flex-wrap gap-4">
              {saleListings.map((listing) => (
                <ListingItem listing={listing} key={listing._id} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="max-w-6xl mx-auto p-3 flex flex-col gap-8 py-7">
        {posts && posts.length > 0 && (
          <div className="flex flex-col gap-6">
            <h2 className="text-4xl font-bold text-slate-600 text-center">
              Recent Blogs
            </h2>
            <Link
              className="text-sm text-blue-800 hover:underline"
              to={"/blogs"}
            >
              View all posts
            </Link>
            <div className="flex flex-wrap gap-4">
              {posts.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
