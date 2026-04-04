import { getAllNotes } from "@/lib/notes";
import NotesSearchClient from "@/components/NotesSearchClient";

export default function Page() {
  const notes = getAllNotes();

  return <NotesSearchClient notes={notes} />;
}