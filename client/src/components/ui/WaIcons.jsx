/**
 * WhatsApp-style icon wrappers.
 * Uses lucide-react (thin outline) for shared icons + a few custom SVGs
 * for WA-specific shapes (status ring, channels megaphone, new chat).
 */
import {
  Archive,
  ArrowLeft,
  Camera,
  CheckSquare,
  Filter,
  LogOut,
  MessageCircleMore,
  Mic,
  MoreVertical,
  Paperclip,
  Plus,
  Search,
  SendHorizontal,
  Settings,
  Smile,
  SquarePen,
  Star,
  Sticker,
  Users,
  Video,
  X,
} from "lucide-react";

const defaultProps = {
  size: 22,
  strokeWidth: 1.9,
  absoluteStrokeWidth: false,
  color: "currentColor",
};

function withDefaults(Icon, extra = {}) {
  return function WaIcon(props) {
    return <Icon {...defaultProps} {...extra} {...props} />;
  };
}

/** Outline chats (menus, generic) */
export const IconChatsOutline = withDefaults(MessageCircleMore, { size: 24 });

function FilledIcon({ size = 24, width, height, children, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={width ?? size}
      height={height ?? size}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** WhatsApp rail chats */
export function IconChats(props) {
  return (
    <FilledIcon {...props}>
      <path
        fill="currentColor"
        d="M19.005 3.175H4.674C3.642 3.175 3 3.789 3 4.821V21.02l3.544-3.521h12.461c1.033 0 2.064-1.06 2.064-2.093V4.824c0-1.032-1.03-1.649-2.064-1.649Zm-4.747 9.808H7.698c-.526 0-.95-.424-.95-.95s.424-.95.95-.95h6.56c.526 0 .95.424.95.95s-.424.95-.95.95Zm2.993-4.101H7.698c-.525 0-.95-.425-.95-.95s.425-.95.95-.95h9.553c.526 0 .95.425.95.95s-.424.95-.95.95Z"
      />
    </FilledIcon>
  );
}

export function IconCalls(props) {
  return (
    <FilledIcon {...props}>
      <path
        fill="currentColor"
        d="M19.95 21c-2.08 0-4.14-.45-6.17-1.36a18.3 18.3 0 0 1-5.55-3.87 18.47 18.47 0 0 1-3.87-5.54C3.46 8.18 3 6.13 3 4.04A1.02 1.02 0 0 1 4.05 3H8.1c.23 0 .44.08.63.24a.9.9 0 0 1 .32.56l.65 3.5c.03.27.03.5-.02.67-.05.19-.15.35-.28.48L6.97 10.9c.34.62.73 1.21 1.2 1.79.45.57.96 1.13 1.5 1.66A17.59 17.59 0 0 0 13.1 17l2.35-2.35a1.61 1.61 0 0 1 1.3-.4l3.45.7c.23.07.43.19.57.36.16.18.23.37.23.59v4.05A1.02 1.02 0 0 1 19.95 21ZM6.03 9l1.64-1.65L7.25 5H5.03c.08.68.2 1.36.34 2.03.16.66.37 1.32.66 1.97Zm8.95 8.95a12.42 12.42 0 0 0 4.02 1v-2.2l-2.35-.48-1.67 1.68Z"
      />
    </FilledIcon>
  );
}

export function IconCommunities(props) {
  return (
    <FilledIcon {...props}>
      <path
        fill="currentColor"
        d="M12 5.25a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5Zm6.75 1.25a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5Zm-13.5 0a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5ZM12 12c2.4 0 7.25 1.2 7.25 3.6V18.5h-14.5V15.6C4.75 13.2 9.6 12 12 12Zm7.9.45c.9.35 2.6 1.15 2.6 2.7v3.35h-2.25v-2.9c0-.75-.25-1.35-.7-1.8.1-.05.2-.1.35-.15v-.2Zm-15.8 0c.15.05.25.1.35.15-.45.45-.7 1.05-.7 1.8v2.9H1.5v-3.35c0-1.55 1.7-2.35 2.6-2.7Z"
      />
    </FilledIcon>
  );
}
export const IconSettings = withDefaults(Settings, { size: 24 });
export const IconArchive = withDefaults(Archive, { size: 22 });
export const IconSearch = withDefaults(Search, { size: 22 });
export const IconMenu = withDefaults(MoreVertical, { size: 22 });
export const IconPlus = withDefaults(Plus, { size: 20 });
export const IconBack = withDefaults(ArrowLeft, { size: 24 });
export const IconAttach = withDefaults(Paperclip, { size: 24 });
export const IconEmoji = withDefaults(Smile, { size: 24 });
export const IconSticker = withDefaults(Sticker, { size: 24 });
export const IconMic = withDefaults(Mic, { size: 24 });
export const IconSend = withDefaults(SendHorizontal, { size: 22 });
export const IconClose = withDefaults(X, { size: 22 });
export const IconStar = withDefaults(Star, { size: 20 });
export const IconLogout = withDefaults(LogOut, { size: 20 });
export const IconGroup = withDefaults(Users, { size: 22 });
export const IconFilter = withDefaults(Filter, { size: 20 });
export const IconSelect = withDefaults(CheckSquare, { size: 20 });
export const IconVideo = withDefaults(Video, { size: 24 });
export const IconCamera = withDefaults(Camera, { size: 22 });
export function IconChannels(props) {
  return (
    <FilledIcon {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M19.25 3.9c.5-.33 1.15.03 1.15.63v15c0 .6-.65.96-1.15.63l-5.9-3.91H8.5A3.75 3.75 0 0 1 4.75 12.5v-1a3.75 3.75 0 0 1 3.75-3.75h4.85l5.9-3.85ZM8.5 9.75A1.75 1.75 0 0 0 6.75 11.5v1A1.75 1.75 0 0 0 8.5 14.25h5.15l5.75 3.8V5.95l-5.75 3.8H8.5Z"
      />
      <path
        fill="currentColor"
        d="M6.75 15.75h1.5v2.1a.9.9 0 0 1-.5.81l-1.85 1.05A.75.75 0 0 1 4.5 19.05v-1.95a1.35 1.35 0 0 1 2.25-.9V15.75Z"
      />
    </FilledIcon>
  );
}

export function IconMedia(props) {
  return (
    <FilledIcon {...props}>
      <path
        fill="currentColor"
        d="M13.25 12.5 12.1 11a.48.48 0 0 0-.4-.2c-.17 0-.3.07-.4.2l-1.68 2.2a.47.47 0 0 0-.06.53c.1.18.25.27.46.27h7.96c.21 0 .37-.1.46-.28.09-.18.07-.35-.07-.52l-2.42-3.17a.48.48 0 0 0-.4-.2c-.17 0-.3.06-.4.2l-1.9 2.47ZM8 18c-.55 0-1.02-.2-1.41-.59-.4-.39-.59-.86-.59-1.41V4c0-.55.2-1.02.59-1.41C6.98 2.19 7.45 2 8 2h12c.55 0 1.02.2 1.41.59.4.39.59.86.59 1.41v12c0 .55-.2 1.02-.59 1.41-.39.4-.86.59-1.41.59H8Zm0-2h12V4H8v12Zm-4 6c-.55 0-1.02-.2-1.41-.59-.4-.39-.59-.86-.59-1.41V7c0-.28.1-.52.29-.71.19-.2.43-.29.71-.29.28 0 .52.1.71.29.2.19.29.43.29.71v13h13c.28 0 .52.1.71.29.2.19.29.43.29.71 0 .28-.1.52-.29.71A.94.94 0 0 1 17 22H4Z"
      />
    </FilledIcon>
  );
}
export function IconNewChat({ size = 24, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      {...props}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M19.33 4C20.81 4 22 5.2 22 6.67v10.66c0 1.48-1.2 2.67-2.67 2.67H5.67A2.67 2.67 0 0 1 3 17.33V8.85L.94 5.53A1 1 0 0 1 1.8 4h17.54Zm-9.8 9h1.98v1.97c0 .43.25.85.67.98a1 1 0 0 0 1.31-.94v-2.02h1.98c.43 0 .85-.25.98-.67a1 1 0 0 0-.94-1.31h-2.02V9.03c0-.43-.25-.85-.67-.98a1 1 0 0 0-1.31.94v2.02H9.49a1 1 0 0 0-.94 1.31c.13.42.55.67.98.67Z"
      />
    </svg>
  );
}
export const IconNewChatEdit = withDefaults(SquarePen, { size: 22 });

export function IconStatus(props) {
  return (
    <FilledIcon {...props}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.75a9.25 9.25 0 0 1 8.03 4.64.9.9 0 1 1-1.56.9A7.45 7.45 0 0 0 12 4.55a.9.9 0 0 1 0-1.8Zm7.38 12.86a.9.9 0 0 1 1.23.34A9.25 9.25 0 0 1 12 21.25a.9.9 0 0 1 0-1.8 7.45 7.45 0 0 0 6.72-4.12.9.9 0 0 1 .66-.72ZM4.62 15.61A7.45 7.45 0 0 0 12 19.45a.9.9 0 1 1 0 1.8A9.25 9.25 0 0 1 3.39 7.39a.9.9 0 1 1 1.56.9 7.45 7.45 0 0 0-.33 7.32Z"
      />
    </FilledIcon>
  );
}

export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
