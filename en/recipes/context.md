# Share page context

Start with the smallest useful description of the current view, such as a file name and line number. The application decides which fields can be shared.

1. Show `ContextIndicator` near the composer or in the HUD.
2. Use `ContextInspector` to explain which selection or source will accompany a message.
3. Use `ContextControls` to let people pin a snapshot, pause tracking or remove a source.
4. Capture a snapshot at send time. Save it with the message so navigating away won’t change what the recipient sees.

Try moving between files in the editor demo. Check that a pinned context stays put, paused tracking stops updates, and resuming reflects the current selection. Remove sensitive content before sending anything to a model.
