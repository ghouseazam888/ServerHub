import { useState } from "react";

const UserAvatar = ({ user }) => {
    const [failedImageUrl, setFailedImageUrl] = useState("");
    const showProfileImage =
        user?.profileImage && user.profileImage !== failedImageUrl;

    return (
        <div className="user-avatar" aria-label={user?.name}>
            <span>{user?.name?.charAt(0).toUpperCase()}</span>
            {showProfileImage && (
                <img
                    src={user.profileImage}
                    alt=""
                    onError={() => setFailedImageUrl(user.profileImage)}
                />
            )}
        </div>
    );
};

export default UserAvatar;
