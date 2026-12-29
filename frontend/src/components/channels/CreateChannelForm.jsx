
import { useEffect, useState } from "react";
import { getServerRoles } from "../../services/roleService";

const CreateChannelForm = ({
    serverId,
    onSubmit,
    creating,
    error
}) => {

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("General");
    const [isPrivate, setIsPrivate] = useState(false);
    const [type, setType] = useState("text");
    const [roles, setRoles] = useState([]);
    const [allowedRoles, setAllowedRoles] = useState([]);
    const [rolesError, setRolesError] = useState("");

    useEffect(() => {
        if (!serverId) return undefined;

        let active = true;
        getServerRoles(serverId)
            .then((response) => {
                if (active) {
                    setRoles(response.roles || []);
                    setRolesError("");
                }
            })
            .catch((loadError) => {
                if (active) {
                    setRolesError(
                        loadError.response?.data?.message ||
                        "Unable to load channel access roles."
                    );
                }
            });

        return () => {
            active = false;
        };
    }, [serverId]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!name.trim()) {
            return;
        }

        const channelData = {
            name: name.trim(),
            description: description.trim(),
            category,
            isPrivate,
            type,
            allowedRoles: isPrivate ? allowedRoles : []
        };

        const success = await onSubmit(channelData);

        if (success) {
            setName("");
            setDescription("");
            setCategory("General");
            setIsPrivate(false);
            setType("text");
            setAllowedRoles([]);
        }
    };

    return (
        <div className="card create-channel-card">

            <h2>Create Channel</h2>

            <form onSubmit={handleSubmit}>

                <div className="form-group">
                    <label>Channel Name *</label>

                    <input
                        type="text"
                        placeholder="Enter channel name"
                        value={name}
                        onChange={(event) =>
                            setName(event.target.value)
                        }
                        maxLength={50}
                        required
                    />
                </div>

                <div className="form-group">
                    <label>Description</label>

                    <textarea
                        placeholder="Describe this channel"
                        value={description}
                        onChange={(event) =>
                            setDescription(event.target.value)
                        }
                        rows={3}
                        maxLength={200}
                    />
                </div>

                <div className="form-group">
                    <label>Category</label>

                    <select
                        value={category}
                        onChange={(event) =>
                            setCategory(event.target.value)
                        }
                    >
                        <option value="General">General</option>
                        <option value="Text Channels">Text Channels</option>
                        <option value="Announcements">Announcements</option>
                        <option value="Support">Support</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Channel Type</label>
                    <select
                        value={type}
                        onChange={(event) => setType(event.target.value)}
                    >
                        <option value="text">Text Channel</option>
                        <option value="voice">Voice Channel</option>
                    </select>
                </div>

                <div className="form-group channel-privacy-group">
                    <label className="checkbox-label">
                        <input
                            type="checkbox"
                            className="form-checkbox"
                            checked={isPrivate}
                            onChange={(event) =>
                                setIsPrivate(event.target.checked)
                            }
                        />
                        <span>Private Channel</span>
                    </label>
                </div>

                {isPrivate && (
                    <fieldset className="form-group">
                        <legend>Who can access this channel?</legend>
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={allowedRoles.includes("member")}
                                onChange={(event) =>
                                    setAllowedRoles((current) =>
                                        event.target.checked
                                            ? [...current, "member"]
                                            : current.filter((role) => role !== "member")
                                    )
                                }
                            />
                            <span>All server members</span>
                        </label>
                        {roles.map((role) => (
                            <label className="checkbox-label" key={role._id}>
                                <input
                                    type="checkbox"
                                    checked={allowedRoles.includes(role._id)}
                                    onChange={(event) =>
                                        setAllowedRoles((current) =>
                                            event.target.checked
                                                ? [...current, role._id]
                                                : current.filter((id) => id !== role._id)
                                        )
                                    }
                                />
                                <span>{role.name}</span>
                            </label>
                        ))}
                        {rolesError && (
                            <p className="error-message">{rolesError}</p>
                        )}
                    </fieldset>
                )}

                {error && (
                    <p className="error-message">{error}</p>
                )}

                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={creating || !name.trim()}
                >
                    {creating ? "Creating..." : "Create Channel"}
                </button>

            </form>
        </div>
    );
};

export default CreateChannelForm;
