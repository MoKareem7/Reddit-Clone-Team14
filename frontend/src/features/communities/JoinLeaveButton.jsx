import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { joinCommunity, leaveCommunity } from "./communitiesApi";

export default function JoinLeaveButton({ community, onChanged }) {
  const { isLoggedIn, openLogin } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function toggle() {
    if (!isLoggedIn) { openLogin(); return; }
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await (community.isMember ? leaveCommunity(community.id) : joinCommunity(community.id));
      onChanged(result.community);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }
  return <div className="community-membership"><button className="community-create-link" type="button" onClick={toggle} disabled={pending}>{pending ? "Updating..." : community.isMember ? "Leave" : "Join"}</button>{error && <p className="community-error" role="alert">{error}</p>}</div>;
}
