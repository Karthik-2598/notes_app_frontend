import {configureStore, createSlice} from '@reduxjs/toolkit';

const notesSlice = createSlice({
    name: 'notes',
    initialState: {
        activeNote: null,
        notesList: [],
        history: [],
    },
    reducers:{
        setNotesList: (state,action)=>{
            state.notesList = action.payload;
        },
        setActiveNote: (state,action) => {
            state.activeNote = action.payload;
        },
        updateActiveNoteContent: (state,action)=>{
            if(state.activeNote){
                state.activeNote.content = action.payload;
            }
        },
        setHistory: (state,action)=>{
            state.history = action.payload;
        },
        updateNoteInList: (state,action)=>{
            const updatedNote = action.payload;
            const index = state.notesList.findIndex(n=> n.id === updatedNote.id);

            if(index!==-1){
                state.notesList[index] = updatedNote;
            }
        }
    },
});

export const {setNotesList, setActiveNote, updateActiveNoteContent, setHistory, updateNoteInList} = notesSlice.actions;
export const store = configureStore({reducer:{notes: notesSlice.reducer}});