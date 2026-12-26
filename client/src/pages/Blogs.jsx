import { Link, useSearchParams } from "react-router-dom";

import { useEffect, useState } from "react";
import PostCard from "../components/PostCard";

export default function Blogs() {
  const [params] = useSearchParams();
  const category = params.get("category");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [limit, setLimit] = useState(9);
  useEffect(() => {
    const controller = new AbortController();
    const fetchPosts = async () => {
      setLoading(true);
      setError(false);
      try {
        const query = new URLSearchParams({ limit: limit + 1 });
        if (category) query.set("category", category);
        const res = await fetch("/api/post/getposts?" + query, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.posts)) throw new Error();
        setPosts(data.posts);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchPosts();
    return () => controller.abort();
  }, [category, limit]);

  return (
    <div>
      <div className="flex flex-col gap-6 p-28 px-3 max-w-6xl mx-auto ">
        <h1 className="text-3xl font-bold lg:text-6xl">Welcome to my Blogs</h1>
        <p className="text-gray-500 text-xs sm:text-sm">
          Here you&apos;ll find a variety of articles and blogs on topics such as
          real estate investments, buying, selling and renting
          properties.
        </p>
      </div>

      <div className="max-w-6xl mx-auto p-3 flex flex-col gap-8 py-7">
        {category && <Link to="/blogs" className="text-blue-800 underline">View all posts</Link>}
        {loading ? <p role="status">Loading posts...</p> : error ? (
          <p role="alert">Could not load the articles. Please try again.</p>
        ) : !posts.length ? <p>No posts found.</p> : (
          <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-semibold text-center">{category || "Recent Posts"}</h2>
            <div className="flex flex-wrap gap-4">
              {posts.slice(0, limit).map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
            {posts.length > limit && (
              <button className="text-blue-800 underline" onClick={() => setLimit(limit + 9)}>
                Show more
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
