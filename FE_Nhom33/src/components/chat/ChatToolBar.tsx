import { Bold, Heading, Italic, Link, List, ListOrdered, TextQuote, Underline } from "lucide-react";
import { useCallback, useEffect, useState, type RefObject } from "react";

export function ChatToolBar({
    inputRef,
    onInsert,
}: {
    inputRef: RefObject<HTMLDivElement | null>;
    onInsert?: () => void;
}) {
    const [active, setActive] = useState<Record<string, boolean>>({});

    const isInsideTag = useCallback((tagNames: string[]) => {
        const el = inputRef.current;
        const sel = window.getSelection();
        if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return false;

        let cur: Node | null = sel.anchorNode;
        while (cur && cur !== el) {
            if (cur.nodeType === Node.ELEMENT_NODE && tagNames.includes((cur as HTMLElement).tagName)) {
                return true;
            }
            cur = cur.parentNode;
        }
        return false;
    }, [inputRef]);

    const syncActive = useCallback(() => {
        const el = inputRef.current;
        const sel = window.getSelection();
        if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) {
            setActive({});
            return;
        }

        setActive({
            heading: isInsideTag(["H1", "H2", "H3", "H4", "H5", "H6"]),
            bold: document.queryCommandState("bold"),
            italic: document.queryCommandState("italic"),
            underline: document.queryCommandState("underline"),
            quote: isInsideTag(["BLOCKQUOTE"]),
            list: document.queryCommandState("insertUnorderedList"),
            ordered: document.queryCommandState("insertOrderedList"),
        });
    }, [inputRef, isInsideTag]);

    useEffect(() => {
        const el = inputRef.current;
        if (!el) return;
        const events = ["keyup", "mouseup", "input", "focus"] as const;
        events.forEach((evt) => el.addEventListener(evt, syncActive));
        document.addEventListener("selectionchange", syncActive);
        return () => {
            events.forEach((evt) => el.removeEventListener(evt, syncActive));
            document.removeEventListener("selectionchange", syncActive);
        };
    }, [inputRef, syncActive]);

    const ensureEditorFocus = () => {
        const el = inputRef.current;
        if (!el) return null;
        el.focus();
        const sel = window.getSelection();
        if (sel && (!sel.anchorNode || !el.contains(sel.anchorNode))) {
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        return el;
    };

    const exec = (command: string, value?: string) => {
        if (!ensureEditorFocus()) return;
        document.execCommand(command, false, value);
        onInsert?.();
        syncActive();
    };

    const toggleBlock = (tagNames: string[], targetTag: string) => {
        if (!ensureEditorFocus()) return;
        const nextTag = isInsideTag(tagNames) ? "P" : targetTag;
        document.execCommand("formatBlock", false, nextTag);
        onInsert?.();
        syncActive();
    };

    const handleLink = () => {
        const el = ensureEditorFocus();
        if (!el) return;

        const sel = window.getSelection();
        const selectedText = sel?.toString() ?? "";
        document.execCommand("insertText", false, `[${selectedText}](url)`);

        if (!selectedText && sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            if (range.startContainer.nodeType === Node.TEXT_NODE) {
                const offset = Math.max(0, range.startOffset - 6);
                range.setStart(range.startContainer, offset);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
            }
        }
        onInsert?.();
        syncActive();
    };

    const decorationFeature = [
        { key: "heading", name: "Tiêu đề", onClick: () => toggleBlock(["H1", "H2", "H3", "H4", "H5", "H6"], "H3"), Icon: Heading },
        { key: "bold", name: "Chữ đậm", onClick: () => exec("bold"), Icon: Bold },
        { key: "italic", name: "Chữ nghiêng", onClick: () => exec("italic"), Icon: Italic },
        { key: "underline", name: "Chữ gạch chân", onClick: () => exec("underline"), Icon: Underline },
        { key: "quote", name: "Trích dẫn", onClick: () => toggleBlock(["BLOCKQUOTE"], "BLOCKQUOTE"), Icon: TextQuote },
        { key: "link", name: "Link", onClick: handleLink, Icon: Link },
    ];

    const listAndTaskFeature = [
        { key: "list", name: "Danh sách", onClick: () => exec("insertUnorderedList"), Icon: List },
        { key: "ordered", name: "Danh sách đánh số", onClick: () => exec("insertOrderedList"), Icon: ListOrdered },
    ];

    return (
        <div className="bg-white h-12 flex items-center px-2 py-2 border-t border-gray-200">
            {decorationFeature.map((ele, index) => (
                <div title={ele.name} key={index}>
                    <ele.Icon
                        className={`rounded transition-colors cursor-pointer p-1.5 ${active[ele.key] ? "bg-blue-100 text-blue-600" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"}`}
                        size={"2rem"}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={ele.onClick}
                    />
                </div>
            ))}
            <div className="w-px mx-1.5 h-6 bg-gray-200"></div>
            {listAndTaskFeature.map((ele, index) => (
                <div title={ele.name} key={index}>
                    <ele.Icon
                        className={`rounded transition-colors cursor-pointer p-1.5 ${active[ele.key] ? "bg-blue-100 text-blue-600" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"}`}
                        size={"2rem"}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={ele.onClick}
                    />
                </div>
            ))}
        </div>
    );
}
