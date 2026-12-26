import { Modal, Table, Button } from "flowbite-react";
import useDashboardRows from "./useDashboardRows";
import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { HiOutlineExclamationCircle } from "react-icons/hi";

export default function DashPosts() {
  const { currentUser } = useSelector((state) => state.user);
  const { rows: userPosts, setRows: setUserPosts, loading, error, setError, more, showMore } =
    useDashboardRows(`/api/post/getposts?userId=${currentUser._id}`, "posts", true);
  const [showModal, setShowModal] = useState(false);
  const [postIdToDelete, setPostIdToDelete] = useState("");
  const handleDeletePost = async () => {
    setShowModal(false);
    try {
      const res = await fetch(
        `/api/post/deletepost/${postIdToDelete}/${currentUser._id}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        setError("Could not delete the record. Please try again.");
      } else {
        setUserPosts((prev) =>
          prev.filter((post) => post._id !== postIdToDelete)
        );
      }
    } catch (error) {
      setError("Could not delete the record. Please try again.");
    }
  };
  return (
    <div className="min-w-0 table-auto overflow-x-auto md:mx-auto p-3 scrollbar scrollbar-track-slate-100 scrollbar-thumb-slate-300 dark:scrollbar-track-slate-700 dark:scrollbar-thumb-slate-500">
      <h1 className="text-3xl font-semibold text-center my-7">Post Details</h1>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {loading ? (
        <p role="status">Loading...</p>
      ) : userPosts.length > 0 ? (
        <>
          <Table hoverable className="shadow-md border-collapse">
            <Table.Head className="bg-gray-700 text-white text-xl [&_th]:bg-gray-700 [&_th]:text-center">
              <Table.HeadCell className="border border-gray-400">
                Date created
              </Table.HeadCell>
              <Table.HeadCell className="border border-gray-400">
                Post title
              </Table.HeadCell>
              <Table.HeadCell className="border border-gray-400">
                Post Category
              </Table.HeadCell>
              <Table.HeadCell className="border border-gray-400">
                Actions
              </Table.HeadCell>
            </Table.Head>
            {userPosts.map((post) => (
              <Table.Body
                className="divide-y text-center py-4 text-xl"
                key={post._id}
              >
                <Table.Row className="bg-white dark:border-gray-700 dark:bg-gray-800">
                  <Table.Cell className="border border-gray-400">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </Table.Cell>
                  <Table.Cell className="border border-gray-400 whitespace-normal">
                    {" "}
                    {/* Added whitespace-normal class */}
                    <Link
                      className="font-medium text-gray-700"
                      to={`/post/${post.slug}`}
                    >
                      {post.title}
                    </Link>
                  </Table.Cell>
                  <Table.Cell className="border border-gray-400 font-medium text-gray-700">
                    {post.category}
                  </Table.Cell>
                  <Table.Cell className="border border-gray-400">
                    <Link className="mr-3 text-blue-800 hover:underline" to={`/update-post/${post._id}`}>Edit</Link>
                    <span
                      onClick={() => {
                        setShowModal(true);
                        setPostIdToDelete(post._id);
                      }}
                      className="font-medium text-red-500 hover:underline cursor-pointer"
                    >
                      Delete
                    </span>
                  </Table.Cell>
                </Table.Row>
              </Table.Body>
            ))}
          </Table>
          {more && (
            <button type="button" onClick={showMore} className="mt-4 text-blue-800 underline">
              Show more
            </button>
          )}
        </>
      ) : (
        !error && <p>You have no posts yet!</p>
      )}
      <Modal
        show={showModal}
        onClose={() => setShowModal(false)}
        popup
        size="md"
        className="max-w-sm mx-auto py-5"
      >
        <Modal.Header />
        <Modal.Body>
          <div className="text-center py-5">
            <HiOutlineExclamationCircle className="h-14 w-14 text-gray-400 dark:text-gray-200 mb-4 mx-auto" />
            <h3 className="mb-5 text-lg bg-gray-700 text-white">
              Are you sure you want to delete this post?
            </h3>
            <div className="flex justify-center gap-4">
              <Button color="failure" onClick={handleDeletePost}>
                Yes, I&apos;m sure
              </Button>
              <Button color="gray" onClick={() => setShowModal(false)}>
                No, cancel
              </Button>
            </div>
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
}
