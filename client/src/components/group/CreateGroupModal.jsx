import AddGroupMembersPanel from "./AddGroupMembersPanel";

/** Kept for menu "New group" — same Add group members flow as New chat. */
function CreateGroupModal({ open, onClose, onCreated }) {
  if (!open) return null;

  return (
    <div className="wa-overlay-panel" role="presentation">
      <div className="wa-overlay-panel-inner">
        <AddGroupMembersPanel
          onBack={onClose}
          onCreated={(conversation) => {
            onCreated?.(conversation);
            onClose?.();
          }}
        />
      </div>
    </div>
  );
}

export default CreateGroupModal;
