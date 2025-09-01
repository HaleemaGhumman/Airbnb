import React, { useContext, useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { UserContext } from "../userContext";
import Loading from "./Loading";
import AccountNav from "./AccountNav";
import PlacesPage from "./PlacesPage";
import axios from "axios";

const API = import.meta.env.VITE_API_BASE_URL;

const Account = () => {
  const [redirect, setRedirect] = useState(null);
  const [editable, setEditable] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState(""); 
  const [showMessage, setShowMessage] = useState(false); 
  const [showConfirm, setShowConfirm] = useState(false); 
  const { ready, user, setUser } = useContext(UserContext);
  let { subpage } = useParams();
  if (!subpage) subpage = "profile";

  useEffect(() => {
    if (user) setFormData({ name: user.name, email: user.email, password: "" });
  }, [user]);

  // Logout function
  async function logout() {
    try {
      await axios.post(`${API}/logout`, {}, { withCredentials: true });
      setUser(null);
      setMessage("Logout successfully");
      setShowMessage(true);
      setRedirect("/");
    } catch (err) {
      console.error("Logout error:", err);
      setMessage("Error logging out");
      setShowMessage(true);
    }
  }

  // Update profile
  async function updateProfile(e) {
    e.preventDefault();
    try {
      const response = await axios.put(`${API}/profile`, formData, { withCredentials: true });
      setUser(response.data.user);
      setMessage("Profile updated successfully");
      setShowMessage(true);
      setEditable(false);
      setFormData({ ...formData, password: "" });
    } catch (err) {
      console.error(err);
      setMessage("Error updating profile");
      setShowMessage(true);
    }
  }

  // Delete account
  async function confirmDeleteAccount() {
    try {
      await axios.delete(`${API}/profile`, { withCredentials: true });
      setUser(null);
      setMessage("Account deleted successfully");
      setShowMessage(true);
      setRedirect("/");
    } catch (err) {
      console.error(err);
      setMessage("Error deleting account");
      setShowMessage(true);
    } finally {
      setShowConfirm(false);
    }
  }

  if (redirect) return <Navigate to={redirect} />;
  if (!ready) return <Loading />;
  if (ready && !user && !redirect) return <Navigate to="/login" />;

  return (
    <div className="relative">
      {/* Navbar */}
      <AccountNav />

      {/* Content container */}
      <div className="max-w-2xl mx-auto p-6 relative">
        {subpage === "profile" && (
          <div className="bg-white shadow-md rounded-xl p-6 mt-6 relative">
            {!editable ? (
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">{user.name}</h2>
                <p className="text-gray-600 mb-2">{user.email}</p>
                <p className="text-gray-400 mb-4">Role: {user.role}</p>
                <p className="text-gray-400 mb-4">
                  Joined: {user.created_at ? new Date(user.created_at).toLocaleDateString() : "N/A"}
                </p>

                <div className="flex flex-col items-center gap-2 mt-4">
                  <button
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg"
                    onClick={() => setEditable(true)}
                  >
                    Edit Profile
                  </button>
                  <button
                    className="bg-red-500 text-white px-4 py-2 rounded-lg"
                    onClick={logout}
                  >
                    Logout
                  </button>
                  <button
                    className="bg-gray-700 text-white px-4 py-2 rounded-lg"
                    onClick={() => setShowConfirm(true)}
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            ) : (
              <form className="flex flex-col gap-4" onSubmit={updateProfile}>
                <label className="flex flex-col">
                  Name:
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="border px-3 py-2 rounded-lg"
                    required
                  />
                </label>
                <label className="flex flex-col">
                  Email:
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="border px-3 py-2 rounded-lg"
                    required
                  />
                </label>
                <label className="flex flex-col">
                  Password:
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Leave blank to keep current password"
                    className="border px-3 py-2 rounded-lg"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="bg-green-500 text-white px-4 py-2 rounded-lg"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    className="bg-gray-500 text-white px-4 py-2 rounded-lg"
                    onClick={() => setEditable(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {subpage === "places" && <PlacesPage />}

        {/* Delete confirmation modal */}
        {showConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-xl shadow-lg max-w-sm w-full text-center">
              <p className="mb-4 font-medium">
                Are you sure you want to permanently delete your account? This action cannot be undone.
              </p>
              <div className="flex justify-center gap-2">
                <button
                  className="bg-red-500 text-white px-4 py-2 rounded-lg"
                  onClick={confirmDeleteAccount}
                >
                  Yes, Delete
                </button>
                <button
                  className="bg-gray-500 text-white px-4 py-2 rounded-lg"
                  onClick={() => setShowConfirm(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success/Error message modal */}
        {showMessage && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-xl shadow-lg max-w-sm w-full text-center">
              <p className="mb-4 font-medium text-green-600">{message}</p>
              <button
                className="bg-blue-500 text-white px-4 py-2 rounded-lg"
                onClick={() => setShowMessage(false)}
              >
                Okay
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Account;
