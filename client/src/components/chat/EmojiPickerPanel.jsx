import EmojiPicker, {
  EmojiStyle,
  Theme,
  Categories,
} from "emoji-picker-react";
import { X } from "lucide-react";

/**
 * WhatsApp-like emoji panel above the composer.
 * Uses emoji-picker-react (search + category tabs + grid).
 */
function EmojiPickerPanel({ open, onClose, onSelect }) {
  if (!open) return null;

  return (
    <div className="wa-emoji-panel" role="dialog" aria-label="Emoji picker">
      <div className="wa-emoji-panel-toolbar">
        <span>Emoji</span>
        <button
          type="button"
          className="wa-icon-btn"
          aria-label="Close emoji picker"
          onClick={onClose}
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      <EmojiPicker
        onEmojiClick={(emojiData) => {
          onSelect?.(emojiData.emoji);
        }}
        theme={Theme.LIGHT}
        emojiStyle={EmojiStyle.APPLE}
        searchPlaceHolder="Search emoji"
        previewConfig={{ showPreview: false }}
        skinTonesDisabled
        height={360}
        width="100%"
        categories={[
          { category: Categories.SUGGESTED, name: "Recent" },
          { category: Categories.SMILEYS_PEOPLE, name: "Smileys & People" },
          { category: Categories.ANIMALS_NATURE, name: "Animals & Nature" },
          { category: Categories.FOOD_DRINK, name: "Food & Drink" },
          { category: Categories.TRAVEL_PLACES, name: "Travel & Places" },
          { category: Categories.ACTIVITIES, name: "Activities" },
          { category: Categories.OBJECTS, name: "Objects" },
          { category: Categories.SYMBOLS, name: "Symbols" },
          { category: Categories.FLAGS, name: "Flags" },
        ]}
      />
    </div>
  );
}

export default EmojiPickerPanel;
