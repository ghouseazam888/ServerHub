
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { updateUserProfile } from "../../services/userService";

const getEditableStatus = (status) =>
    ["Available", "Busy", "Away"].includes(status) ? status : "Available";

const UserProfile = () => {

    const { user, updateUser } = useAuth();

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (!success) return undefined;

        const timeout = setTimeout(() => {
            setSuccess("");
        }, 3000);

        return () => clearTimeout(timeout);
    }, [success]);

    const [formData, setFormData] = useState({
        name: user?.name || "",
        username: user?.username || "",
        email: user?.email || "",
        profileImage: user?.profileImage || "",
        status: getEditableStatus(user?.status)
    });

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleEdit = () => {
        setFormData({
            name: user?.name || "",
            username: user?.username || "",
            email: user?.email || "",
            profileImage: user?.profileImage || "",
            status: getEditableStatus(user?.status)
        });

        setIsEditing(true);
        setError("");
        setSuccess("");
    };

    const handleCancel = () => {
        setIsEditing(false);
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setLoading(true);
            setError("");
            setSuccess("");

            const response = await updateUserProfile(formData);

            updateUser(response.user);

            setIsEditing(false);
            setSuccess("Profile updated successfully!");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to update profile."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return <p>Please login to view your profile.</p>;
    }

    return (
        <div className="user-profile-page">

            <div className="user-profile-header">
                <div>
                    <h2>My Profile</h2>
                    <p>View and manage your personal information.</p>
                </div>

                {!isEditing && (
                    <button
                        className="profile-edit-btn"
                        onClick={handleEdit}
                    >
                        Edit Profile
                    </button>
                )}
            </div>

            {error && (
                <div className="profile-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="profile-success" role="status" aria-live="polite">
                    {success}
                </div>
            )}

            <div className="user-profile-card">

                <div className="profile-avatar-section">

                    {formData.profileImage ? (
                        <img
                            src={formData.profileImage}
                            alt="Profile"
                            className="profile-avatar"
                        />
                    ) : (
                        <div className="profile-avatar-placeholder">
                            {(user.name || "U").charAt(0).toUpperCase()}
                        </div>
                    )}

                    <div>
                        <h3>{user.name}</h3>
                        <p>@{user.username}</p>

                        <span className={`profile-status ${getEditableStatus(user.status).toLowerCase()}`}>
                            {getEditableStatus(user.status)}
                        </span>
                    </div>

                </div>

                <div className="profile-divider"></div>

                {isEditing ? (

                    <form onSubmit={handleSubmit} autoComplete="off">

                        <div className="profile-form-group">
                            <label>Full Name</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="profile-form-group">
                            <label>Username</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="profile-form-group">
                            <label>Email Address</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="off"
                                required
                            />
                        </div>

                        <div className="profile-form-group">
                            <label>Profile Image URL</label>
                            <input
                                type="url"
                                name="profileImage"
                                value={formData.profileImage}
                                onChange={handleChange}
                                placeholder="https://example.com/image.jpg"
                                autoComplete="off"
                            />
                        </div>

                        <div className="profile-form-group">
                            <label>Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                autoComplete="off"
                            >
                                <option value="Available">Available</option>
                                <option value="Busy">Busy</option>
                                <option value="Away">Away</option>
                            </select>
                        </div>

                        <div className="profile-form-actions">

                            <button
                                type="submit"
                                className="profile-save-btn"
                                disabled={loading}
                            >
                                {loading ? "Saving..." : "Save Changes"}
                            </button>

                            <button
                                type="button"
                                className="profile-cancel-btn"
                                onClick={handleCancel}
                                disabled={loading}
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                ) : (

                    <div className="profile-details">

                        <div className="profile-detail-item">
                            <span>Full Name</span>
                            <strong>{user.name}</strong>
                        </div>

                        <div className="profile-detail-item">
                            <span>Username</span>
                            <strong>@{user.username}</strong>
                        </div>

                        <div className="profile-detail-item">
                            <span>Email Address</span>
                            <strong>{user.email}</strong>
                        </div>

                        <div className="profile-detail-item">
                            <span>Account Status</span>
                            <strong>{user.status || "Available"}</strong>
                        </div>

                    </div>

                )}

            </div>

        </div>
    );
};

export default UserProfile;
