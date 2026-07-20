import React from 'react';
import { useEditor, EditorContent  } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

export default function Editor() {
    const editor = useEditor({
        extensions: [StarterKit],
        content: "<p>Escribe tu novela aquí...</p>",
    });

    return (
        <div style={{ border: "1px solid #ccc", padding: "20px", borderRadius: "8px" }}>
            <EditorContent editor={editor} />
        </div>
    );
}
