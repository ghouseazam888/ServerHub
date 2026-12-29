
const CreateServerForm = ({
    serverName,
    setServerName,
    serverDescription,
    setServerDescription,
    creating,
    createError,
    onSubmit
}) => {

    return (
        <div>

            <div className="content-heading">
                <div>
                    <h1>Create a Server</h1>
                    <p>
                        Build your own community on ServerHub.
                    </p>
                </div>
            </div>

            <div
                className="card"
                style={{ maxWidth: "600px" }}
            >

                <form onSubmit={onSubmit}>

                    <div className="form-group">
                        <label>Server Name </label>

                        <input
                            type="text"
                            placeholder="Enter server name"
                            value={serverName}
                            onChange={(event) =>
                                setServerName(event.target.value)
                            }
                            maxLength={50}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Description</label>

                        <textarea
                            placeholder="Describe your server"
                            value={serverDescription}
                            onChange={(event) =>
                                setServerDescription(event.target.value)
                            }
                            rows={4}
                            maxLength={200}
                        />
                    </div>

                    {createError && (
                        <p className="error-message create-server-error" role="alert">
                            {createError}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={creating}
                    >
                        {creating ? "Creating..." : "Create Server"}
                    </button>

                </form>

            </div>

        </div>
    );
};

export default CreateServerForm;
