import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ConversationList from "../conversation/ConversationList";
import CreateGroupModal from "../group/CreateGroupModal";
import SearchPanel from "../search/SearchPanel";
import NewChatPanel from "../chat/NewChatPanel";
import { listConversations } from "../../api/conversation.api";
import { logout } from "../../api/auth.api";
import { restoreSocketSession, socket } from "../../socket/socket";
import { useAuthStore } from "../../store/useAuthStore";
import {
  IconCamera,
  IconGroup,
  IconLogout,
  IconMenu,
  IconNewChat,
  IconStar,
} from "../ui/WaIcons";

function Sidebar({
  onSelectConversation,
  activeConversationId,
  activeConversation,
  showNewChat,
  onShowNewChat,
  filter,
  onFilterChange,
  onUnreadCountChange,
}) {
  const navigate = useNavigate();
  const clearUser = useAuthStore((state) => state.clearUser);
  const [openCreateGroup, setOpenCreateGroup] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [groupCount, setGroupCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  async function loadFilterCounts() {
    try {
      const res = await listConversations();
      const conversations = (res.data?.data || []).filter(
        (item) => !item.archived
      );
      const unread = conversations.reduce(
        (sum, item) => sum + (item.unreadCount > 0 ? 1 : 0),
        0
      );
      const groups = conversations.filter((item) => item.type === "group").length;
      setUnreadCount(unread);
      setGroupCount(groups);
      onUnreadCountChange?.(unread);
    } catch (error) {
      console.error("Failed to load filter counts:", error);
    }
  }

  useEffect(() => {
    loadFilterCounts();
  }, [refreshKey]);

  useEffect(() => {
    const handleUpdated = () => {
      loadFilterCounts();
    };

    const handleReconnect = () => {
      setRefreshKey((prev) => prev + 1);
      restoreSocketSession(activeConversation);
    };

    socket.on("conversation_updated", handleUpdated);
    socket.on("connect", handleReconnect);
    socket.io.on("reconnect", handleReconnect);

    return () => {
      socket.off("conversation_updated", handleUpdated);
      socket.off("connect", handleReconnect);
      socket.io.off("reconnect", handleReconnect);
    };
  }, [activeConversation]);

  function handleSelectConversation(conversation, options = {}) {
    if (!conversation?.id) return;

    restoreSocketSession(conversation);
    onSelectConversation?.(conversation);

    if (options.refreshList) {
      setRefreshKey((prev) => prev + 1);
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      clearUser();
      navigate("/login");
    }
  }

  return (
    <aside className="wa-sidebar">
      <div className="wa-sidebar-header">
        <h1 className="wa-sidebar-brand">WhatsApp</h1>
        <div className="wa-sidebar-actions">
          <button
            type="button"
            className="wa-icon-btn wa-mobile-only"
            aria-label="Camera"
            title="Camera"
          >
            <IconCamera />
          </button>
          <button
            type="button"
            className="wa-icon-btn"
            aria-label="Menu"
            title="Menu"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((open) => !open);
            }}
          >
            <IconMenu />
          </button>
          <button
            type="button"
            className="wa-icon-btn wa-icon-btn--accent wa-desktop-only"
            aria-label="New chat"
            title="New chat"
            onClick={() => onShowNewChat?.(true)}
          >
            <IconNewChat />
          </button>

          {menuOpen && (
            <div className="wa-menu" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setOpenCreateGroup(true);
                }}
              >
                <IconGroup width={18} height={18} />
                New group
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onFilterChange?.("favorites");
                }}
              >
                <IconStar />
                Starred messages
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onFilterChange?.(
                    filter === "archived" ? "all" : "archived"
                  );
                }}
              >
                Select chats
              </button>
              <button type="button" onClick={() => setMenuOpen(false)}>
                Mark all as read
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  handleLogout();
                }}
              >
                <IconLogout />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="wa-sidebar-body">
        <SearchPanel
          filter={filter}
          onFilterChange={onFilterChange}
          unreadCount={unreadCount}
          groupCount={groupCount}
          onSelectConversation={(conversation) =>
            handleSelectConversation(conversation, { refreshList: true })
          }
        />

        <div className="wa-sidebar-list-slot">
          <ConversationList
            key={refreshKey}
            listFilter={filter}
            onSelectConversation={handleSelectConversation}
            activeConversationId={activeConversationId}
          />
        </div>
      </div>

      <div className="wa-sidebar-footer wa-desktop-only">
        <span>Get WhatsApp for Windows</span>
        <strong>Download</strong>
      </div>

      <button
        type="button"
        className="wa-fab wa-mobile-only"
        aria-label="New chat"
        onClick={() => onShowNewChat?.(true)}
      >
        <IconNewChat />
      </button>

      <NewChatPanel
        open={showNewChat}
        onClose={() => onShowNewChat?.(false)}
        onSelectConversation={(conversation) =>
          handleSelectConversation(conversation, { refreshList: true })
        }
      />

      <CreateGroupModal
        open={openCreateGroup}
        onClose={() => setOpenCreateGroup(false)}
        onCreated={(conversation) => {
          handleSelectConversation(conversation, { refreshList: true });
        }}
      />
    </aside>
  );
}

export default Sidebar;
