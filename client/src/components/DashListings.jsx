import { Modal, Table, Button } from "flowbite-react";
import useDashboardRows from "./useDashboardRows";
import { useState } from "react";
import { HiOutlineExclamationCircle } from "react-icons/hi";

export default function DashListings() {
  const { rows: userListings, setRows: setUserListings, loading, error, setError, more, showMore } =
    useDashboardRows("/api/listing/get", null, true);
  const [showModal, setShowModal] = useState(false);
  const [listingIdToDelete, setListingIdToDelete] = useState("");

  const handleDeleteListing = async () => {
    setShowModal(false);
    try {
      const res = await fetch(
        `/api/listing/deletebyadmin/${listingIdToDelete}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        setError("Could not delete the record. Please try again.");
      } else {
        setUserListings((prev) =>
          prev.filter((listing) => listing._id !== listingIdToDelete)
        );
      }
    } catch (error) {
      setError("Could not delete the record. Please try again.");
    }
  };
  return (
    <div
      className="min-w-0 table-auto overflow-x-auto md:mx-auto p-3
    scrollbar scrollbar-track-slate-100
    scrollbar-thumb-slate-300 max-w-4xl w-full mx-auto"
    >
      <h1 className="text-3xl font-semibold text-center my-7">
        Property Listings
      </h1>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {loading ? (
        <p role="status">Loading...</p>
      ) : userListings.length > 0 ? (
        <>
          <Table hoverable className="shadow-md border border-gray-300">
            <Table.Head className="bg-gray-700 text-white text-xl [&_th]:bg-gray-700 [&_th]:text-center">
              <Table.HeadCell className="border border-gray-400 px-4 py-2">
                Date updated
              </Table.HeadCell>
              <Table.HeadCell className="border border-gray-400 px-4 py-2">
                Property Name
              </Table.HeadCell>
              <Table.HeadCell className="border border-gray-400 px-4 py-2">
                Property Address
              </Table.HeadCell>
              <Table.HeadCell className="border border-gray-400 px-4 py-2">
                Delete Property
              </Table.HeadCell>
            </Table.Head>

            {userListings.map((listing) => (
              <Table.Body
                className="divide-y text-center py-4 text-xl"
                key={listing._id}
              >
                <Table.Row className="bg-white">
                  <Table.Cell className="border border-gray-400 px-4 py-2">
                    {new Date(listing.updatedAt).toLocaleDateString()}
                  </Table.Cell>
                  <Table.Cell className="border border-gray-400 px-4 py-2 font-medium text-gray-700">
                    {listing.name}
                  </Table.Cell>
                  <Table.Cell className="border border-gray-400 px-4 py-2 font-medium text-gray-700">
                    {listing.address}
                  </Table.Cell>
                  <Table.Cell className="border border-gray-400 px-4 py-2">
                    <span
                      onClick={() => {
                        setShowModal(true);
                        setListingIdToDelete(listing._id);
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
        !error && <p>You have no Listings yet!</p>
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
              Are you sure you want to delete this listing?
            </h3>
            <div className="flex justify-center gap-4">
              <Button color="failure" onClick={handleDeleteListing}>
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
