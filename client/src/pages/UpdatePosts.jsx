import { displayImage } from "../displayImage";
import DOMPurify from "dompurify";
import { Alert, Button, FileInput, Select, TextInput } from "flowbite-react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import useImageUpload from "../useImageUpload";
import { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";

export default function UpdatePosts() {
  const [file, setFile] = useState(null);
  const { upload, uploading, imageUploadError } = useImageUpload();
  const [formData, setFormData] = useState({});
  const [publishError, setPublishError] = useState(null);
  const { postId } = useParams();

  const navigate = useNavigate();
  const { currentUser } = useSelector((state) => state.user);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchPost() {
      setPublishError(null);
      try {
        const res = await fetch("/api/post/getposts?postId=" + encodeURIComponent(postId), {
          signal: controller.signal,
        });
        const data = await res.json();
        const post = data.posts?.[0];
        if (!res.ok || !post || post.userId !== currentUser._id) {
          setPublishError("This post is unavailable for editing.");
          return;
        }
        setFormData({ ...post, content: DOMPurify.sanitize(post.content, { USE_PROFILES: { html: true } }) });
      } catch {
        if (!controller.signal.aborted) setPublishError("Unable to load this post.");
      }
    }
    fetchPost();
    return () => controller.abort();
  }, [postId, currentUser._id]);

  if (formData._id !== postId) {
    return publishError ? <p role="alert">{publishError}</p> : <p role="status">Loading post...</p>;
  }

  const handleUploadImage = () => upload([file], (image) => {
    setFormData((previous) => ({ ...previous, image }));
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(
        `/api/post/updatepost/${formData._id}/${currentUser._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setPublishError(data.message);
        return;
      }

      if (res.ok) {
        setPublishError(null);
        navigate(`/post/${data.slug}`);
      }
    } catch (error) {
      setPublishError("Something went wrong");
    }
  };
  return (
    <div className="p-3 max-w-3xl mx-auto min-h-screen">
      <h1 className="text-center text-3xl my-7 font-semibold">Update post</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-4 sm:flex-row justify-between">
          <TextInput
            type="text"
            placeholder="Title"
            required
            id="title"
            className="flex-1"
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            value={formData.title}
          />
          <Select
            value={formData.category || "uncategorized"}
            onChange={(e) =>
              setFormData({ ...formData, category: e.target.value })
            }
          >
            <option value="uncategorized">Select a category</option>
            <option value="Buying and selling">Buying and selling</option>
            <option value="Investing strategy">Investing strategy</option>
            {formData.category && !["uncategorized", "Buying and selling", "Investing strategy"].includes(formData.category) && (
              <option value={formData.category}>{formData.category}</option>
            )}
          </Select>
        </div>
        <div className="flex gap-4 items-center justify-between border-4 border-teal-500 border-dotted p-3">
          <FileInput
            type="file"
            disabled={uploading}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <Button
            disabled={uploading}
            onClick={handleUploadImage}
            type="button"
            size="sm"
            outline
            className="bg-slate-700 text-black rounded-lg p-3 uppercase hover:opacity-95 disabled:opacity-80"
          >
            {uploading ? "Uploading..." : "Upload Image"}
          </Button>
        </div>
        {imageUploadError && <Alert color="failure">{imageUploadError}</Alert>}
        {formData.image && (
          <img
            src={displayImage(formData.image)}
            alt="upload"
            className="w-full h-72 object-cover"
          />
        )}
        <ReactQuill
          theme="snow"
          value={formData.content}
          placeholder="Write something..."
          className="h-72 mb-12"
          required
          onChange={(value) => {
            setFormData({ ...formData, content: value });
          }}
        />
        <Button
          disabled={uploading}
          type="submit"
          className="bg-slate-700 text-white rounded-lg p-3 uppercase hover:opacity-95 disabled:opacity-80"
        >
          Update
        </Button>
        {publishError && (
          <Alert className="mt-5" color="failure">
            {publishError}
          </Alert>
        )}
      </form>
    </div>
  );
}
