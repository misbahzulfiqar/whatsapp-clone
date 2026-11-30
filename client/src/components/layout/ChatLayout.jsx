import { useState } from "react";
import Sidebar from "./Sidebar";
import NavRail from "./NavRail";
import MobileBottomNav from "./MobileBottomNav";
import CallsView from "./CallsView";
import CommunitiesView from "./CommunitiesView";
import UpdatesView from "./UpdatesView";
import MediaLibraryModal from "../media/MediaLibraryModal";
import SettingsView from "./SettingsView";

function PlaceholderView({ title, text }) {
  return (
    <div className="wa-placeholder-view">
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function ChatLayout({
  children,
  onSelectConversation,
  activeConversationId,
  activeConversation,
  connectionState,
}) {
  const [activeView, setActiveView] = useState("chats");
  const [showNewChat, setShowNewChat] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [filter, setFilter] = useState("all");
  const [unreadCount, setUnreadCount] = useState(0);

  const chatOpen = Boolean(activeConversationId);
  const showBottomNav = activeView !== "chats" || !chatOpen;

  const bannerLabel =
    connectionState === "reconnecting" || connectionState === "disconnected"
      ? "Connection lost. Reconnecting…"
      : connectionState === "error"
        ? "Connection error — retrying…"
        : connectionState === "failed"
          ? "Could not reconnect"
          : null;

  function handleChangeView(view) {
    setActiveView(view);
    if (view !== "chats") {
      onSelectConversation?.(null);
    }
  }

  return (
    <div
      className={[
        "wa-app",
        bannerLabel ? "wa-app--banner" : "",
        chatOpen ? "wa-app--chat-open" : "wa-app--list",
        showBottomNav ? "wa-app--with-bottom-nav" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {bannerLabel && (
        <div
          className={`wa-connection-banner${
            connectionState === "failed" ? " wa-connection-banner--failed" : ""
          }`}
          role="status"
        >
          {bannerLabel}
        </div>
      )}

      <NavRail
        activeView={activeView === "updates" ? "status" : activeView}
        onChangeView={(view) =>
          handleChangeView(view === "status" ? "updates" : view)
        }
        unreadCount={unreadCount}
        onOpenMedia={() => setShowMedia(true)}
        onOpenArchived={() => {
          handleChangeView("chats");
          setFilter("archived");
        }}
      />

      {activeView === "chats" && (
        <>
          <Sidebar
            onSelectConversation={onSelectConversation}
            activeConversationId={activeConversationId}
            activeConversation={activeConversation}
            showNewChat={showNewChat}
            onShowNewChat={setShowNewChat}
            filter={filter}
            onFilterChange={setFilter}
            onUnreadCountChange={setUnreadCount}
          />
          <main className="wa-main">{children}</main>
        </>
      )}

      {activeView === "calls" && <CallsView />}
      {activeView === "updates" && <UpdatesView />}
      {activeView === "communities" && <CommunitiesView />}
      {activeView === "channels" && (
        <PlaceholderView
          title="Channels"
          text="Channels list UI shell. Wire feeds later."
        />
      )}
      {activeView === "settings" && <SettingsView />}

      <MobileBottomNav
        activeView={
          activeView === "status" || activeView === "channels"
            ? "updates"
            : activeView
        }
        onChangeView={handleChangeView}
        unreadCount={unreadCount}
      />

      <MediaLibraryModal open={showMedia} onClose={() => setShowMedia(false)} />
    </div>
  );
}

export default ChatLayout;
