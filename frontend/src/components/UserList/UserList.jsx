import './UserList.css';

export function UserList({ users, currentUserId }) {
  if (!users || users.length === 0) {
    return (
      <div className="user-list">
        <h3>
          Users <span className="user-count">0</span>
        </h3>
        <div className="no-users">No users connected</div>
      </div>
    );
  }

  return (
    <div className="user-list">
      <h3>
        Users <span className="user-count">{users.length}</span>
      </h3>
      
      <div className="user-items">
        {users.map((user) => (
          <div key={user.userId} className="user-item">
            <div
              className="user-color"
              style={{ backgroundColor: user.color }}
              title={`${user.username}'s color`}
            />
            <span className="user-name">{user.username}</span>
            {user.userId === currentUserId && (
              <span className="user-you">YOU</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
